import React, { useEffect, useState } from 'react';
import './VentanaDelayEscape.css'; 
import { on, off } from '../services/Websocket';
import NotSoFast from '../NotSoFastComponent/NotSoFast';

function VentanaDelayEscape({ isOpen, mensaje, onCerrar, myCards, myPlayerID, gameId }) {
  const [mostrarNSF, setMostrarNSF] = useState(false);

  useEffect(() => {
    setMostrarNSF(false);

    const handleMostrarNSF = (data) => {
      if(myPlayerID !== data.player_id){
        setMostrarNSF(true);
      }
    }

    on("evento_jugado", handleMostrarNSF);

    return () => {
      off("evento_jugado", handleMostrarNSF);
    }
  },[myPlayerID]);

  if (!isOpen) {
    return null;
  }
  
  return (
    <div className="overlay-notificacion">
      <div className="modal-notificacion">
        <p>{mensaje}</p>
        { mostrarNSF ? (<NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"event"}
                                   setId={0} event_card_id={0} actor_player_id={0}/>) : (null) }
        <button onClick={onCerrar}>Cerrar</button>
      </div>
    </div>
  );
}

export default VentanaDelayEscape;