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

  
    const handleRevelarSecreto = (payload: {
      target_player_id: number;
      secret_id: number;
      secreto_revelado: boolean;
    }) => {
      setPlayers(prevPlayers => 
        prevPlayers.map(player => {
          if (player.player_id !== payload.target_player_id) return player;
          
          const hasSecret = player.player_secrets.some(
           secret => secret.secret_id === payload.secret_id
          );
      
          // Si no tiene el secreto, no hacer nada
          if (!hasSecret) return player;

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
    
    const handleRobarSecretoEV = (data) => {
      console.log("Evento robar_secreto_evento recibido:", data);
  
      const secretsUpdate = data.secrets;
  
      if (!secretsUpdate) {
        console.error("No se encontraron secretos en el evento", data);
        return;
      }

      console.log("Secretos a actualizar:", secretsUpdate);

      setPlayers(prevPlayers => {
        return prevPlayers.map(player => {
      // Obtener TODOS los secretos de este jugador desde el backend
          const newSecretsFromBackend = secretsUpdate.filter(
            s => s.player_id === player.player_id
          );
  
      // Si no hay secretos para este jugador, dejarlo con array vacío
          if (newSecretsFromBackend.length === 0) {
            return { ...player, player_secrets: [] };
          }
  
      // Construir el array de secretos con la información del backend + info del frontend
          const updatedSecrets = newSecretsFromBackend.map(backendSecret => {
        
            const existingSecret = player.player_secrets.find(
              s => s.secret_id === backendSecret.secret_id
            );

            if (existingSecret) {
              return {
                ...existingSecret,
                player_id: backendSecret.player_id, // Actualizar por si cambió
                revelado: backendSecret.revealed
              };
            } else {
              let description = "";
              let card_type = "secret";
          
              for (const p of prevPlayers) {
                const foundSecret = p.player_secrets.find(
                  s => s.secret_id === backendSecret.secret_id
                );
                if (foundSecret) {
                  description = foundSecret.description || "";
                  card_type = foundSecret.card_type || "secret";
                  break;
                }
              }

              return {
                secret_id: backendSecret.secret_id,
                card_type: card_type,
                description: description,
                player_id: backendSecret.player_id,
                revelado: backendSecret.revealed
              };
            }
          });
      
         console.log(`Jugador ${player.player_name} (ID: ${player.player_id}) secretos actualizados:`, updatedSecrets);
      
          return { ...player, player_secrets: updatedSecrets };
        });
      });
    };    
    const handleRobarSecreto = (data) => {
      const { from_player_id, to_player_id, secret_id, secreto_revelado } = data;

      setPlayers(prevPlayers => {
        // Primero, encontrar la descripción del secreto antes de modificar el estado
        let secret_description = "";
        const fromPlayer = prevPlayers.find(p => p.player_id === from_player_id);
        if (fromPlayer) {
          const secret = fromPlayer.player_secrets.find(s => s.secret_id === secret_id);
          if (secret) {
            secret_description = secret.description || "";
          }
        }

        // Ahora actualizar los jugadores
        return prevPlayers.map(player => {
          // Actualizar el jugador que perdió el secreto (from_player_id)
          if (player.player_id === from_player_id) {
            const updatedSecrets = player.player_secrets.filter(
              secret => secret.secret_id !== secret_id
            );
             return { ...player, player_secrets: updatedSecrets };
          }
      
          // Actualizar el jugador que recibió el secreto (to_player_id)
          if (player.player_id === to_player_id) {
            const secretExists = player.player_secrets.some(
              secret => secret.secret_id === secret_id
            );
        
            // Si el secreto ya existe, actualizar su estado revelado
            if (secretExists) {
              const updatedSecrets = player.player_secrets.map(secret =>
                secret.secret_id === secret_id
                  ? { ...secret, revelado: secreto_revelado }
                  : secret
              );
              return { ...player, player_secrets: updatedSecrets };
            }
        
            // Si el secreto no existe, agregarlo
            const newSecret = {
              secret_id: secret_id,
              card_type: "secret",
              description: secret_description,
              revelado: secreto_revelado
            };
            showNotification(player.player_name, secret_description, 'revelar');

            return { 
              ...player, 
              player_secrets: [...player.player_secrets, newSecret] 
            };
          }
    
          return player;
        });
      });
    };


    on("robar_secreto_evento", handleRobarSecretoEV);
    on("robar_secreto", handleRobarSecreto);
    // Limpieza al desmontar
    return () => {
      off("cambio_de_turno", handleCambioDeTurno);
      off("revelar_secreto", handleRevelarSecreto);
      off("ocultar_secreto", handleOcultarSecreto);
      off("robar_secreto_evento", handleRobarSecretoEV);
      off("robar_secreto", handleRobarSecreto);
    };
  }, [setPlayers]);

  
  return (
    <>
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
                  <div className="secretos_jugadores" key={`secrets-${player.player_id}-${player.player_secrets.length}`}>
                    {player.player_secrets?.map(secret => (
                      <img
                      id={`secreto_jugadores_${secret.secret_id}`}
                      key={secret.secret_id}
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
