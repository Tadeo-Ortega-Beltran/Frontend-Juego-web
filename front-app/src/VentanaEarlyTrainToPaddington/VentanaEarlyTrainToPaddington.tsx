import React from 'react';
import './VentanaEarlyTrainToPaddington.css'; 
import { useEffect, useState } from 'react';
import { on, off } from '../services/Websocket';
import Api from '../services/Api';
import NotSoFast from '../NotSoFastComponent/NotSoFast';

function VentanaEarlyTrainToPaddington({ isOpen, mensaje, onCerrar, myCards, myPlayerID, gameId }) {

  const [mostrarNSF, setMostrarNSF] = useState(false);
  const [isConfirm, setIsConfirm] = useState(false);
  const [cardId, setCardId] = useState(0);
  const [actorId, setActorId] = useState(0);

  const confirmar = async () => {
    try {
      const objRquest = {
        game_id: gameId,
        player_id: myPlayerID,
        event_card_id: cardId
      };
      await Api.putData("confirmar_evento", objRquest);
      setIsConfirm(false);
      setMostrarNSF(false);
    } catch (err) {
      console.error("error al confirmar evento:", err);
    }
  }
  
  useEffect(() => {
    setIsConfirm(false);

    const handleMostrarNSF = (data) => {
      setIsConfirm(false);
      setCardId(data.event_card_id);
      setActorId(data.actor_player_id);
      if(myPlayerID !== data.actor_player_id){
        setMostrarNSF(true);
        setIsConfirm(false);
      } else {
        setMostrarNSF(false);
        const timeout = setTimeout(() => {
          setIsConfirm(true);
        }, 10000);
        return () => clearTimeout(timeout);
      }
    }

    on("evento_pendiente", handleMostrarNSF);
    on("evento_confirmado", onCerrar);
    on("not_so_fast_jugada", onCerrar);

    return () => {
      off("evento_pendiente", handleMostrarNSF);
      off("evento_confirmado", onCerrar);
      off("not_so_fast_jugada", onCerrar);
    }
  },[myPlayerID, onCerrar]);
  
  if (!isOpen) {
    return null;
  }

  return (
    <div className="overlay-notificacion">
      <div className="modal-notificacion">
        <p>{mensaje}</p>
        { mostrarNSF ? (<NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"event"}
                                   setId={0} event_card_id={cardId} actor_player_id={actorId}/>
                    ) : <button disabled={!isConfirm} onClick={() => confirmar()} className='btn_confirm'> Confirmar Evento </button> }
      </div>
    </div>
  );
}

export default VentanaEarlyTrainToPaddington;