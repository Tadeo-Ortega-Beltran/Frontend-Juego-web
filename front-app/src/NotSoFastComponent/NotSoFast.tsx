import {useState, useEffect } from "react";
import "./NotSoFast.css";
import Api from "../services/Api";

function NotSoFast({
  myCards, gameId, myPlayerId, effect_type,
  // para eventos
  event_card_id, actor_player_id,
  // para sets
   setId}) {
  const [nsf, setNsf] = useState(false);
  const [notCancel, setNotCancel] = useState(true);

  const tengoNSF = () => {
    const tengonsf = myCards.some(card => card.description === "16");
    setNsf(tengonsf);
  }

  const jugar_nsf = async () => {
    const objRequest = {
      game_id: gameId,
      player_id: myPlayerId,
      effect_type: effect_type,
      actor_player_id: actor_player_id,
      event_card_id: event_card_id, 
      set_id: setId
    } 
    try {
      console.log("request:", objRequest);
      await Api.putData("jugar_not_so_fast", objRequest);
    } catch (err) {
      setNotCancel(true)
      console.error("error al usar not so fast:", err);
    }
  }

  useEffect(() => {
    setNotCancel(false);
    tengoNSF();
  }, [myCards]);

  return(
    <div>
      { notCancel ? <p> No se puede cancelar esta accion </p> : null }
      <button className="notSoFast_btn" disabled={!nsf} onClick={() => {jugar_nsf()}}> Jugar Not So fast </button>
    </div>
  )
}

export default NotSoFast;