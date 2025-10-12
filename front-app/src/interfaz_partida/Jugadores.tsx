import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Player, Secret } from './InterfazPartida';
import './Jugadores.css';

const MAX_PLAYERS = 6;

// COMPONENTE JUGADORES
function Jugadores({
  players,
  setPlayers,
  myPlayerID,
  asesino,
  complice,
  primerTurno,
  mySecrets,
}: {
  players: Player[];
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>;
  myPlayerID: number;
  asesino: number | null ;
  complice: number | null ;
  primerTurno: number | null;
  mySecrets : Card[];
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

    const handleRevelarSecreto = (payload:{player_id: number, secret_cards? : Secret[]}) => {
      setPlayers(prevPlayers => {
        const found = prevPlayers.some(p => p.player_id === payload.player_id);
        if (!found) return prevPlayers;
        return prevPlayers.map(player =>
          player.player_id === payload.player_id
          ? { ...player, player_secrets: payload.secret_cards }
          : player
        );
      });
    };
    
    on("revelar_secreto", handleRevelarSecreto);
    // Limpieza al desmontar
    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
      off("revelar_secreto", handleRevelarSecreto);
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
              {player.player_secrets?.map(secret => (
                <img
                  id={`secreto_jugadores_${secret.card_id}`}
                  key={secret.card_id}
                  className={`secreto_jugadores`}
                  src={secret.revelado ? 
                      `/cartas/${secret.description}.png` :
                      `/cartas/5.png`
                  }
                  alt={secret.revelado? `Carta ${secret.description}` : `Carta Oculta`}
                  //onClick={() => toggleCardSelection(card.card_id)} // seleccionar carta al hacer click
                />
              ))}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default Jugadores;
