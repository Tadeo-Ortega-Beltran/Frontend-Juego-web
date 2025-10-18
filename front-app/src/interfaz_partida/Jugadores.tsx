import { useState, useEffect, useMemo } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Player, Secret } from './InterfazPartida';
import './Jugadores.css';

const MAX_PLAYERS = 6;

function Jugadores({
  players = [],
  myPlayerID,
  asesino = null,
  complice = null,
  primerTurno = null,
  mySecrets = [],
  setMySecrets = (() => {}) as React.Dispatch<React.SetStateAction<Secret[]>>,
  turnos = [],
}: {
  players?: Player[];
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
    const orderIds = Array.isArray(turnos) && turnos.length
      ? turnos.map(Number).filter(Number.isFinite)
      : players.map(p => p.player_id);

    const seen = new Set<number>();
    const ordered: (Player | null)[] = [];

    // Primero, en el orden provisto por "turnos"
    for (const id of orderIds) {
      const p = players.find(pl => pl.player_id === id);
      if (p && !seen.has(p.player_id)) {
        ordered.push(p);
        seen.add(p.player_id);
      }
    }
    // Luego, cualquier jugador que no estuvo en "turnos"
    for (const p of players) {
      if (!seen.has(p.player_id)) {
        ordered.push(p);
        seen.add(p.player_id);
      }
    }
    // Relleno hasta MAX_PLAYERS
    while (ordered.length < MAX_PLAYERS) ordered.push(null);
    return ordered.slice(0, MAX_PLAYERS);
  }, [players, turnos]);

  // Turno actual
  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);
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

    on("cambio_de_turno", handleCambioDeTurno);
    on("set_creado", handleSetCreado);

    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
      off("set_creado", handleSetCreado);
    };
  }, [players]);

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
                  {player.player_name}{" "}
                  {player.player_id === myPlayerID && (
                    <span className="you-tag">(YOU)</span>
                  )}
                </p>
              </div>

              {/* Mis secretos (sin lógica de revelado/ocultamiento) */}
              {player.player_id === myPlayerID && (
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
                    </div>
                  ))}
                </div>
              )}

              {/* Secretos de los demás: siempre boca abajo (3 slots) */}
              {player.player_id !== myPlayerID && (
                <div className="secretos_jugadores">
                  {[0, 1, 2].map((idx) => (
                    <img
                      key={`sec_${player.player_id}_${idx}`}
                      className="secreto_jugadores"
                      src="/cartas/5.png"
                      alt="Secreto oculto"
                      onError={(e) => { e.currentTarget.src = '/cartas/5.png'; }}
                    />
                  ))}
                </div>
              )}

              {/* Sets de detective (portada por set, ignora "14") */}
              <div className="sets_detective">
                {(detectiveSetsByPlayer[player.player_id!] ?? []).map((setInfo) => {
                  const cover = setInfo.images.find(d => String(d) !== '14');
                  return (
                    <div key={`set_${player.player_id}_${setInfo.setId}`} className="set_detective">
                      {cover ? (
                        <img
                          key={`cover_${player.player_id}_${setInfo.setId}`}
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
  );
}

export default Jugadores;