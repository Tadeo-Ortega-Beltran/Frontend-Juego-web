import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import './Jugadores.css';

const MAX_PLAYERS = 6;

// TO DO: 1) implementar caso vista "yo asesino/complice" => ver al otro , 2) probar conexiones


// COMPONENTE JUGADORES
function Jugadores({
  players,
  myPlayerID,
  asesino,
  complice
}: {
  players: { id: string; avatar: string }[];
  myPlayerID: string;
  asesino: string;
  complice: string
}) {
  
  // Completa el array con slots vacíos
  const slots: ({ id: string; avatar: string } | null)[] = [...players];
  while (slots.length < MAX_PLAYERS) {
    slots.push(null);
  }

  // ESCUCHO EL TURNO ACTUAL
  const [turnoActual, setTurnoActual] = useState<string | null>("Emiliano");

  useEffect(() => {
    connectWebSocket(); // Asegura la conexión

    // Listener para el evento "cambio_de_turno"
    const handleCambioDeTurno = (payload: { game_id: string; player_id: string }) => {
      if (payload && payload.player_id) {
        setTurnoActual(payload.player_id);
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
          key={player ? player.id : `empty_${i}`}
          id={`player_${i}`}
          className={
            `jugador` +
            (player ? "" : " jugador-vacio") +
            (player && player.id === turnoActual ? " jugador-turno" : "") +
            (
              // Si miPlayerID es asesino o complice, marco a ambos (asesino y complice)
              (myPlayerID === asesino || myPlayerID === complice) && player && (player.id === asesino || player.id === complice)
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
                  src={`src/assets/avatar/${player.avatar}.png`}
                  alt={`Avatar de ${player.id}`}
                />
                <p className="jugador-nick">{player.id}</p>
              </div>
              <div className="secretos_jugadores">
                <img className="secreto_jugadores" src="src/assets/cartas/05.png" />
                <img className="secreto_jugadores" src="src/assets/cartas/05.png" />
                <img className="secreto_jugadores" src="src/assets/cartas/05.png" />
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default Jugadores;