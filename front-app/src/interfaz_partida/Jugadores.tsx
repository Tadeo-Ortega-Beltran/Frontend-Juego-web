import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Player, Secret } from './InterfazPartida';
import './Jugadores.css';

const MAX_PLAYERS = 6;

// COMPONENTE JUGADORES
function Jugadores({
  players,
  myPlayerID,
  asesino,
  complice,
  primerTurno,
  mySecrets,
  setMySecrets,
}: {
  players: Player[];
  myPlayerID: number;
  asesino: number | null ;
  complice: number | null ;
  primerTurno: number | null;
  mySecrets: Secret[];
  setMySecrets: React.Dispatch<React.SetStateAction<Secret[]>>;
}) {

  // Completa el array con slots vacíos
  const slots: ({ player_name: string; player_avatar: string } & Partial<Player> | null)[] = [...players];
  while (slots.length < MAX_PLAYERS) {
    slots.push(null);
  }

  // Turno actual
  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);
  useEffect(() => {
    setTurnoActual(primerTurno);
  }, [primerTurno]);

  // Secretos revelados de otros jugadores:
  // player_id -> array con descriptions (máximo 3, mantiene orden de revelación)
  const [revealedSecretsByPlayer, setRevealedSecretsByPlayer] = useState<Record<number, string[]>>({});

  const tieneAsesinoComplice = mySecrets.some(
    secret => secret.secret_id === 3 || secret.secret_id === 4
  );

  // Dev check sin 'process'
  const isDev =
    ((((import.meta as any)?.env?.MODE) ?? ((import.meta as any)?.env?.VITE_NODE_ENV) ?? '')
      .toString()
      .toLowerCase() !== 'production') ||
    window.location.hostname === 'localhost';

  useEffect(() => {
    connectWebSocket(); // Asegura la conexión

    // Cambio de turno
    const handleCambioDeTurno = (payload: { game_id: string; player_id: number }) => {
      if (payload && payload.player_id !== undefined) {
        setTurnoActual(Number(payload.player_id));
      }
    };

    // Revelar secreto
    const handleRevelarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;

      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);

      // Normaliza el boolean
      const sr = datos?.secreto_revelado;
      const isRevealed =
        sr === true || String(sr).toLowerCase() === 'true' || Number(sr) === 1;

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId) || !isRevealed) return;

      if (targetId === myPlayerID) {
        // Mi secreto: marcar como revelado (mostrar 👁)
        setMySecrets(prev =>
          prev.map(s => (s.secret_id === secretId ? { ...s, revelado: true } : s))
        );
      } else {
        // Otros: resolvemos la description por el id y la guardamos
        const targetPlayer = players.find(p => p.player_id === targetId);
        const desc = targetPlayer?.player_secrets?.find(s => Number(s.secret_id) === secretId)?.description;
        if (!desc) return; // si no conocemos la description, no podemos mostrar la imagen

        setRevealedSecretsByPlayer(prev => {
          const current = prev[targetId] ?? [];
          if (current.includes(desc)) return prev;
          const next = [...current, desc].slice(0, 3);
          return { ...prev, [targetId]: next };
        });
      }
    };

    // Ocultar secreto (inverso de revelar)
    const handleOcultarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);

      const sr = datos?.secreto_revelado;
      const isHidden =
        sr === false || String(sr).toLowerCase() === 'false' || Number(sr) === 0 || sr === undefined;

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId) || !isHidden) return;

      if (targetId === myPlayerID) {
        // Mi secreto vuelve a oculto: quitar 👁
        setMySecrets(prev =>
          prev.map(s => (s.secret_id === secretId ? { ...s, revelado: false } : s))
        );
      } else {
        // Otros: resolvemos la description por el id y la quitamos del array
        const targetPlayer = players.find(p => p.player_id === targetId);
        const desc = targetPlayer?.player_secrets?.find(s => Number(s.secret_id) === secretId)?.description;
        if (!desc) return;

        setRevealedSecretsByPlayer(prev => {
          const current = prev[targetId] ?? [];
          const next = current.filter(d => d !== desc);
          return { ...prev, [targetId]: next };
        });
      }
    };

    on("cambio_de_turno", handleCambioDeTurno);
    on("revelar_secreto", handleRevelarSecreto);
    on("ocultar_secreto", handleOcultarSecreto);

    /*
    // Helpers de depuración (solo en dev)
    if (isDev) {
      (window as any).__dbg = (window as any).__dbg || {};

      (window as any).__dbg.players = () => {
        const list = players.map(p => ({
          id: p.player_id,
          name: p.player_name,
          secrets: (p.player_secrets ?? []).map(s => ({ id: s.secret_id, description: s.description })),
        }));
        console.table(list);
        return list;
      };

      (window as any).__dbg.mySecrets = () => {
        const list = mySecrets.map(s => ({ id: s.secret_id, description: s.description, revelado: !!s.revelado }));
        console.table(list);
        return list;
      };

      const resolvePlayerByName = (name: string) =>
        players.find(p => p.player_name?.toLowerCase() === String(name).toLowerCase())?.player_id;

      (window as any).__dbg.revelarName = (playerName: string, secretId?: number) => {
        const pid = resolvePlayerByName(playerName);
        if (!pid) return console.warn('Jugador no encontrado:', playerName);
        const sid = secretId ?? (players.find(p => p.player_id === pid)?.player_secrets?.[0]?.secret_id);
        if (!sid) return console.warn('No hay secret_id conocido para', playerName, '(pasá uno manual)');
        handleRevelarSecreto({ datos: { target_player_id: pid, secret_id: sid, secreto_revelado: true } });
      };

      (window as any).__dbg.ocultarName = (playerName: string, secretId?: number) => {
        const pid = resolvePlayerByName(playerName);
        if (!pid) return console.warn('Jugador no encontrado:', playerName);
        const sid = secretId ?? (players.find(p => p.player_id === pid)?.player_secrets?.[0]?.secret_id);
        if (!sid) return console.warn('No hay secret_id conocido para', playerName, '(pasá uno manual)');
        handleOcultarSecreto({ datos: { target_player_id: pid, secret_id: sid, secreto_revelado: false } });
      };

      (window as any).__dbg.revelar = (target_player_id: number, secret_id: number) => {
        handleRevelarSecreto({ datos: { target_player_id, secret_id, secreto_revelado: true } });
      };
      (window as any).__dbg.ocultar = (target_player_id: number, secret_id: number) => {
        handleOcultarSecreto({ datos: { target_player_id, secret_id, secreto_revelado: false } });
      };
    }
    */
    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
      off("revelar_secreto", handleRevelarSecreto);
      off("ocultar_secreto", handleOcultarSecreto);
    };
  }, [myPlayerID, setMySecrets/*, players, mySecrets*/]);

  return (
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
                <p className="jugador-nick">{player.player_name}</p>
              </div>

              {player.player_id === myPlayerID ? (
                <div id="secretos">
                  {mySecrets.map(secret => (
                    <div key={secret.secret_id} className="secreto-propio">
                      <img
                        src={`/cartas/${secret.description}.png`}
                        alt={`Secreto ${secret.description}`}
                        className={`carta_secreto${
                          [3, 4].includes(Number(secret.description)) ? " asesino_complice" : ""
                        }`}
                      />
                      {secret.revelado ? (
                        <p className="icono-revelado" aria-label="Secreto revelado">👁</p>
                      ) : (
                        <p className="icono-no-revelado" aria-hidden="true">⌣</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="secretos_jugadores">
                  {[0, 1, 2].map((idx) => {
                    const revealedForPlayer = revealedSecretsByPlayer[player.player_id!] ?? [];
                    const desc = revealedForPlayer[idx];
                    const src = desc ? `/cartas/${desc}.png` : "/cartas/5.png";
                    return (
                      <img
                        key={`sec_${player.player_id}_${idx}`}
                        className={`secreto_jugadores${desc ? ' revelado' : ''}`}
                        src={src}
                        alt={desc ? `Secreto revelado` : "Secreto oculto"}
                        title={desc ? `desc=${desc}` : 'oculto'}
                        data-desc={desc ?? ''}
                        onError={(e) => {
                          // Fallback al dorso si la imagen por description no existe
                          e.currentTarget.src = '/cartas/5.png';
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default Jugadores;