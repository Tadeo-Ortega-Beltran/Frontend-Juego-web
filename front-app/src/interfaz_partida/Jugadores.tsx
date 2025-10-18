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

  // ESCUCHO EL TURNO ACTUAL
  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);

  // SECRETOS

    // Secretos revelados de otros jugadores: player_id -> array de secret_id revelados (en orden de revelación)
  const [revealedSecretsByPlayer, setRevealedSecretsByPlayer] = useState<Record<number, number[]>>({});
  
  const tieneAsesinoComplice = mySecrets.some(
    secret => secret.secret_id === 3 || secret.secret_id === 4
    );

  useEffect(() => {
  setTurnoActual(primerTurno);
  }, [primerTurno]);

  useEffect(() => {
    connectWebSocket(); // Asegura la conexión

    // Listener para el evento "cambio_de_turno"
    const handleCambioDeTurno = (payload: { game_id: string; player_id: number }) => {
      if (payload && payload.player_id !== undefined) {
        setTurnoActual(Number(payload.player_id));
      }
    };

    // Listener para "revelar_secreto"
    const handleRevelarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;

      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);

      // Normaliza a booleano (acepta true/false, "true"/"false", 1/0, "1"/"0")
      const sr = datos?.secreto_revelado;
      const isRevealed =
        sr === true ||
        String(sr).toLowerCase() === 'true' ||
        Number(sr) === 1;

      console.log('[WS revelar_secreto]', { datos, targetId, secretId, sr, isRevealed });

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId) || !isRevealed) return;

      if (targetId === myPlayerID) {
        setMySecrets(prev =>
          prev.map(s => (s.secret_id === secretId ? { ...s, revelado: true } : s))
        );
      } else {
        setRevealedSecretsByPlayer(prev => {
          const current = prev[targetId] ?? [];
          const next = current.includes(secretId) ? current : [...current, secretId].slice(0, 3);
          console.log('[revealedSecretsByPlayer->next]', targetId, next);
          return { ...prev, [targetId]: next };
        });
      }
    };

    // Listener para "ocultar_secreto" (inverso de revelar)
    const handleOcultarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);
      const sr = datos?.secreto_revelado;
      // Si viene false/0/"false" lo tomamos como ocultado. Si no viene, igualmente procedemos (evento ya indica ocultar).
      const isHidden =
        sr === false || String(sr).toLowerCase() === 'false' || Number(sr) === 0 || sr === undefined;

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId) || !isHidden) return;

      if (targetId === myPlayerID) {
        // Mi secreto vuelve a oculto: quitar 👁 (revelado=false)
        setMySecrets(prev =>
          prev.map(s => (s.secret_id === secretId ? { ...s, revelado: false } : s))
        );
      } else {
        // Otros: volver a mostrar dorso (remover el id de revelados)
        setRevealedSecretsByPlayer(prev => {
          const current = prev[targetId] ?? [];
          const next = current.filter(id => id !== secretId);
          return { ...prev, [targetId]: next };
        });
      }
    };


    on("cambio_de_turno", handleCambioDeTurno);
    on("revelar_secreto", handleRevelarSecreto);
    on("ocultar_secreto", handleOcultarSecreto);

    // Limpieza al desmontar
    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
      off("revelar_secreto", handleRevelarSecreto);
      off("ocultar_secreto", handleOcultarSecreto);
    };
  }, [myPlayerID, setMySecrets]);

  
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
                    const sid = revealedForPlayer[idx];
                    const src = sid ? `/cartas/${sid}.png` : "/cartas/5.png";
                    return (
                      <img
                        key={`sec_${player.player_id}_${idx}`}
                        className="secreto_jugadores"
                        src={src}
                        alt={sid ? `Secreto revelado #${sid}` : "Secreto oculto"}
                        title={sid ? `sid=${sid}` : 'oculto'}
                        data-sid={sid ?? ''}
                        onError={(e) => {
                          console.warn('No se pudo cargar imagen de secreto', { src, sid, playerId: player.player_id });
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