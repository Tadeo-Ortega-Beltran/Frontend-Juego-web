import React from 'react';
import './VentanaEarlyTrainToPaddington.css'; 
import { useEffect, useState } from 'react';
import { on, off } from '../services/Websocket';
import NotSoFast from '../NotSoFastComponent/NotSoFast';

function VentanaEarlyTrainToPaddington({ isOpen, mensaje, onCerrar, myCards, myPlayerID, gameId }) {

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
        { mostrarNSF ? (<NotSoFast myCards={myCards} gameId={gameId} myPlayerId={myPlayerID} effect_type={"event"}/>) : (null) }
        <button onClick={onCerrar}>Cerrar</button>
      </div>
    </div>
  );
}

export default VentanaEarlyTrainToPaddington;