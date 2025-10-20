import { useState, useEffect, useMemo } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Player, Secret } from './InterfazPartida';
import './Jugadores.css';

const MAX_PLAYERS = 6;

const asBool = (v: any) =>
  v === true || Number(v) === 1 || String(v).toLowerCase() === 'true';


interface Notification {
  id: number;
  playerName: string;
  secretDescription: string;
  type: 'revelar' | 'ocultar';
}

function Jugadores({
  players = [],
  setPlayers = (() => {}) as React.Dispatch<React.SetStateAction<Player[]>>,
  myPlayerID,
  asesino = null,
  complice = null,
  primerTurno = null,
  mySecrets = [],
  setMySecrets: _setMySecrets = (() => {}) as React.Dispatch<React.SetStateAction<Secret[]>>,
  turnos = [],
}: {
  players?: Player[];
  setPlayers?: React.Dispatch<React.SetStateAction<Player[]>>;
  myPlayerID: number;
  asesino?: number | null ;
  complice?: number | null ;
  primerTurno?: number | null;
  mySecrets?: Secret[];
  setMySecrets?: React.Dispatch<React.SetStateAction<Secret[]>>;
  turnos?: number[];
}) {

  // Ordena y completa los slots según "turnos"
  const slots: (Player | null)[] = useMemo(() => {
    const orderIds: number[] = Array.isArray(turnos) && turnos.length
      ? turnos.map(Number).filter(Number.isFinite)
      : players.map(p => Number(p.player_id)).filter(Number.isFinite);

    const seen = new Set<number>();
    const ordered: (Player | null)[] = [];

    // Primero, en el orden provisto por "turnos"
    for (const id of orderIds) {
      const p = players.find(pl => Number(pl.player_id) === id);
      const pid = p ? Number(p.player_id) : NaN;
      if (p && Number.isFinite(pid) && !seen.has(pid)) {
        ordered.push(p);
        seen.add(pid);
      }
    }
    // Luego, cualquier jugador que no estuvo en "turnos"
    for (const p of players) {
      const pid = Number(p.player_id);
      if (Number.isFinite(pid) && !seen.has(pid)) {
        ordered.push(p);
        seen.add(pid);
      }
    }
    // Relleno hasta MAX_PLAYERS
    while (ordered.length < MAX_PLAYERS) ordered.push(null);
    return ordered.slice(0, MAX_PLAYERS);
  }, [players, turnos]);

  // ESCUCHO EL TURNO ACTUAL
  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);
  const [notification, setNotification] = useState<Notification | null>(null);
  useEffect(() => {
    setTurnoActual(primerTurno);
  }, [primerTurno]);

  // Si cambia el orden de turnos, toma el primero como turno actual (opcional)
  useEffect(() => {
    if (turnos?.length) setTurnoActual(Number(turnos[0]));
  }, [turnos]);

  // Tipo para sets de detective
  type DetectiveSetInfo = { setId: number; images: string[] };

  // Sets de detective por jugador: player_id -> array de { setId, images }
  const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState<Record<number, DetectiveSetInfo[]>>({});
  const showNotification = (playerName: string, secretDescription: string, type: 'revelar' | 'ocultar') => {
    const id = Date.now();
    
    setNotification({ id, playerName, secretDescription, type });
    
    // Remover la notificación después de 4 segundos
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  useEffect(() => {
    connectWebSocket(); // Asegura la conexión

    // Listener: set_creado (nuevo set de detective)
    const handleSetCreado = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const playerId = Number(datos?.player_id);
      const setId = Number(datos?.set_id);

      if (!Number.isFinite(playerId) || !Number.isFinite(setId)) return;

      // Tomamos SOLO descriptions de las cartas del set
      const setCards = Array.isArray(datos?.set_cards) ? datos.set_cards : [];
      const images: string[] = setCards
        .map((c: any) => String(c?.description ?? '').trim())
        .filter((d: string) => d.length > 0);

      setDetectiveSetsByPlayer(prev => {
        const current = prev[playerId] ?? [];
        const exists = current.some(s => s.setId === setId);
        const nextSet: DetectiveSetInfo = { setId, images };
        return {
          ...prev,
          [playerId]: exists
            ? current.map(s => (s.setId === setId ? nextSet : s))
            : [...current, nextSet],
        };
      });
    };

    // Cambio de turno
    const handleCambioDeTurno = (payload: { game_id: string; player_id: number }) => {
      if (payload && payload.player_id !== undefined) {
        setTurnoActual(Number(payload.player_id));
      }
    };

    // Handler para REVELAR secreto
    const handleRevelarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);
      const revealed = asBool(datos?.secreto_revelado);

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId)) return;

      // 1) Actualiza el estado de players (otros slots)
      setPlayers(prevPlayers =>
        prevPlayers.map(player => {
          if (Number(player.player_id) !== targetId) return player;

          const updatedSecrets = (player.player_secrets || []).map(s =>
            Number(s.secret_id) === secretId ? { ...s, revelado: revealed } : s
          );

          const sUpd = updatedSecrets.find(s => Number(s.secret_id) === secretId);
          if (sUpd) {
            showNotification(player.player_name, String(sUpd.description ?? ''), 'revelar');
          }
          return { ...player, player_secrets: updatedSecrets };
        })
      );

      // 2) Si soy yo, sincroniza también mis secretos propios (overlay REVELADO/OCULTO)
      if (targetId === Number(myPlayerID)) {
        _setMySecrets(prev =>
          prev.map(s => (Number(s.secret_id) === secretId ? { ...s, revelado: true } : s))
        );
      }
    };

    // Handler para OCULTAR secreto
    const handleOcultarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);
      // esperado false/0/“false”
      const isHidden = !asBool(datos?.secreto_revelado) || datos?.secreto_revelado === false;

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId)) return;

      setPlayers(prevPlayers =>
        prevPlayers.map(player => {
          if (Number(player.player_id) !== targetId) return player;

          const updatedSecrets = (player.player_secrets || []).map(s =>
            Number(s.secret_id) === secretId ? { ...s, revelado: false } : s
          );

          const sUpd = updatedSecrets.find(s => Number(s.secret_id) === secretId);
          if (sUpd) {
            showNotification(player.player_name, String(sUpd.description ?? ''), 'ocultar');
          }
          return { ...player, player_secrets: updatedSecrets };
        })
      );

      if (targetId === Number(myPlayerID)) {
        _setMySecrets(prev =>
          prev.map(s => (Number(s.secret_id) === secretId ? { ...s, revelado: false } : s))
        );
      }
    };

    on('cambio_de_turno', handleCambioDeTurno);
    on('set_creado', handleSetCreado);
    on('revelar_secreto', handleRevelarSecreto);
    on('ocultar_secreto', handleOcultarSecreto);

    return () => {
      off('cambio_de_turno', handleCambioDeTurno);
      off('set_creado', handleSetCreado);
      off('revelar_secreto', handleRevelarSecreto);
      off('ocultar_secreto', handleOcultarSecreto);
    };
  }, [setPlayers]);

  return (
    <>
      {/* Popup de notificación */}
      {notification && (
        <>
          <div className="notification-overlay" onClick={() => setNotification(null)} />
          <div className={`notification-popup notification-popup-${notification.type}`}>
            <div className="notification-popup-content">
              <img 
                src={`/cartas/${notification.secretDescription}.png`}
                alt={notification.secretDescription}
                className="notification-popup-img"
              />
              <div className="notification-popup-text">
                <h2>{notification.type === 'revelar' ? 'Secreto Revelado' : 'Secreto Ocultado'}</h2>
                <p className="notification-popup-player">Jugador: <strong>{notification.playerName}</strong></p>
              </div>
            </div>
            <button 
              className="notification-close-btn"
              onClick={() => setNotification(null)}
            >
              ✕
            </button>
          </div>
        </>
      )}

      <div id="jugadores" className="jugadores-grid">
        {slots.map((player, i) => (
          <div
            key={player ? `player_${player.player_name}_${i}` : `empty_${i}`}
            id={`player_${i}`}
            data-testid={`player-slot-${i}`}
            className={
              `jugador` +
              (player ? "" : " jugador-vacio") +
              (player && Number(player.player_id) === Number(turnoActual) ? " jugador-turno" : "") +
              (player && player.player_id === myPlayerID ? " jugador-yo" : "") +
              (
                (myPlayerID === asesino || myPlayerID === complice) && player && (player.player_id === asesino || player.player_id === complice)
                  ? " jugador_asesino_complice"
                  : ""
              )
            }
          >
            {player && (
              <>
                <div className="tag-y-avatar">
                  <img
                    className="jugador-avatar"
                    src={`${player.player_avatar}`}
                    alt={`Avatar de ${player.player_name}`}
                  />
                  <p className="jugador-nick">
                    {player.player_name}{' '}
                    {player.player_id === myPlayerID && (
                      <span className="you-tag">(YOU)</span>
                    )}
                  </p>
                </div>
                {player.player_id === myPlayerID && (
                  <div id="secretos">
                    {mySecrets.map(secret => {
                      const isRev = !!secret.revelado;
                      return (
                        <div key={secret.secret_id} className={`secreto-propio ${isRev ? 'revelado' : 'oculto'}`}>
                          <img
                            src={`/cartas/${secret.description}.png`}
                            alt={`Secreto ${secret.description}`}
                            className={`carta_secreto${[3, 4].includes(Number(secret.description)) ? ' asesino_complice' : ''}`}
                          />
                          <p
                            className={`secret-status ${isRev ? 'revelado' : 'oculto'}`}
                            aria-label={isRev ? 'Secreto revelado' : 'Secreto oculto'}
                          >
                            {isRev ? '👁' : '🛇'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
                {player.player_id !== myPlayerID && (
                  <div className="secretos_jugadores">
                    {(player.player_secrets || []).map(secret => (
                      <img
                        id={`secreto_jugadores_${secret.secret_id}`}
                        key={secret.secret_id}
                        className={`secreto_jugadores`}
                        src={secret.revelado ? `/cartas/${secret.description}.png` : `/cartas/5.png`}
                        alt={secret.revelado ? `Carta ${secret.description}` : `Carta Oculta`}
                        onError={(e) => { e.currentTarget.src = '/cartas/5.png'; }}
                      />
                    ))}
                  </div>
                )}

                <div className="sets_detective">
                  {(detectiveSetsByPlayer[player.player_id!] ?? []).map((setInfo) => {
                    const cover = setInfo.images.find(d => String(d) !== '14');
                    return (
                      <div key={`set_${player.player_id}_${setInfo.setId}`} className="set_detective">
                        {cover ? (
                          <img
                            className="set_detective_card"
                            src={`/cartas/${cover}.png`}
                            alt={`Set ${setInfo.setId} - ${cover}`}
                            onError={(e) => { e.currentTarget.src = '/cartas/back.png'; }}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default Jugadores;
