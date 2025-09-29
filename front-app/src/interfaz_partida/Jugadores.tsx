import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Player } from './InterfazPartida';
import './Jugadores.css';

const MAX_PLAYERS = 6;

// COMPONENTE JUGADORES
function Jugadores({
  players,
  myPlayerID,
  asesino,
  complice,
  primerTurno,
}: {
  players: Player[];
  myPlayerID: number;
  asesino: number | null ;
  complice: number | null ;
  primerTurno: number | null;
}) {
  
  // Completa el array con slots vacíos
  const slots: ({ player_name: string; player_avatar: string } & Partial<Player> | null)[] = [...players];
  while (slots.length < MAX_PLAYERS) {
    slots.push(null);
  }

  // ESCUCHO EL TURNO ACTUAL
  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);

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

    on("cambio_de_turno", handleCambioDeTurno);

    // Limpieza al desmontar
    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
    };
  }, []);

  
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
            // Si miPlayerID es asesino o complice, marco a ambos (asesino y complice)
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
              <div className="secretos_jugadores">
                <img className="secreto_jugadores" src='/cartas/5.png' />
                <img className="secreto_jugadores" src='/cartas/5.png' />
                <img className="secreto_jugadores" src='/cartas/5.png' />
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default Jugadores;