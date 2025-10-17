import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Player, Secret } from './InterfazPartida';
import './Jugadores.css';

const MAX_PLAYERS = 6;

interface Notification {
  id: number;
  playerName: string;
  secretDescription: string;
  type: 'revelar' | 'ocultar';
}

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
  asesino: number | null;
  complice: number | null;
  primerTurno: number | null;
  mySecrets: Secret[];
}) {
  
  // Completa el array con slots vacíos
  const slots: ({ player_name: string; player_avatar: string } & Partial<Player> | null)[] = [...players];
  while (slots.length < MAX_PLAYERS) {
    slots.push(null);
  }

  // ESCUCHO EL TURNO ACTUAL
  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);
  const [notification, setNotification] = useState<Notification | null>(null);
  
  useEffect(() => {
    setTurnoActual(primerTurno);
  }, [primerTurno]);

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

    // Listener para el evento "cambio_de_turno"
    const handleCambioDeTurno = (payload: { game_id: string; player_id: number }) => {
      if (payload && payload.player_id !== undefined) {
        setTurnoActual(Number(payload.player_id));
      }
    };

    on("cambio_de_turno", handleCambioDeTurno);

    // Handler para REVELAR secreto
    const handleRevelarSecreto = (payload: {
      target_player_id: number;
      secret_id: number;
      secreto_revelado: boolean;
    }) => {
      setPlayers(prevPlayers => 
        prevPlayers.map(player => {
          if (player.player_id !== payload.target_player_id) return player;

          const updatedSecrets = player.player_secrets.map(secret =>
            secret.secret_id === payload.secret_id
            ? { ...secret, revelado: payload.secreto_revelado }
            : secret
          );
          
          const secretoActualizado = updatedSecrets.find(s => s.secret_id === payload.secret_id);
          if (secretoActualizado) {
            showNotification(player.player_name, secretoActualizado.description, 'revelar');
          }

          return { ...player, player_secrets: updatedSecrets };
        })
      );
    };

    // Handler para OCULTAR secreto
    const handleOcultarSecreto = (payload: {
      target_player_id: number;
      secret_id: number;
      secreto_revelado: boolean;
    }) => {
      setPlayers(prevPlayers => 
        prevPlayers.map(player => {
          if (player.player_id !== payload.target_player_id) return player;

          const updatedSecrets = player.player_secrets.map(secret =>
            secret.secret_id === payload.secret_id
            ? { ...secret, revelado: payload.secreto_revelado }
            : secret
          );
          
          const secretoActualizado = updatedSecrets.find(s => s.secret_id === payload.secret_id);
          if (secretoActualizado) {
            showNotification(player.player_name, secretoActualizado.description, 'ocultar');
          }

          return { ...player, player_secrets: updatedSecrets };
        })
      );
    };

    on("revelar_secreto", handleRevelarSecreto);
    on("ocultar_secreto", handleOcultarSecreto);

    // Limpieza al desmontar
    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
      off("revelar_secreto", handleRevelarSecreto);
      off("ocultar_secreto", handleOcultarSecreto);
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
                      alt={secret.revelado ? `Carta ${secret.description}` : `Carta Oculta`}
                    />
                  ))}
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
