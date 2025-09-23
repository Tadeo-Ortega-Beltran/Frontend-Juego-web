import { useState, useEffect } from 'react';
import { connectWebSocket, subscribe, unsubscribe } from '../services/Websocket';
import type { WSMessage } from '../services/Websocket';
import './InterfazPartida.css';

type InterfazPartidaProps = { // parametros de InterfaPartida
  miPlayerId: string; // para detectar de quien es el turno -> mostrar o no el boton de jugar turno
};

function InterfazPartida({ miPlayerId }: InterfazPartidaProps) {
  const [isPlayerTurn, setIsPlayerTurn] = useState(false);

  // Websocket: cambio de turno
  useEffect(() => { 
    connectWebSocket();
    const handleWSMessage = (data: WSMessage) => {
      if (data.type === "cambio_de_turno" && data.payload?.player_id) {
        setIsPlayerTurn(data.payload.player_id === miPlayerId);
      }
    };
    subscribe(handleWSMessage);
    return () => {
      unsubscribe(handleWSMessage);
    };
  }, []);

  // Contenido de la interfaz
  return (
    <div>
      {isPlayerTurn && <button>Jugar turno</button>}
      {/* Otros componentes */}
    </div>
  );
}

export default InterfazPartida;