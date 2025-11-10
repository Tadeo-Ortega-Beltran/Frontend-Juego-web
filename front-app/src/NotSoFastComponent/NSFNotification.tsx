import { useState, useEffect } from "react";
import type { Player } from "../interfaz_partida/InterfazPartida";
import { off, on } from "../services/Websocket";
import "./NSFNotification.css";

function NSFNotification ({players}) {
  const [nsf, setNsf] = useState(false);
  const [actor, setActor] = useState<Player | null>(null);

  useEffect(() => {
    setNsf(false);

    const handleNotiNSF = (data) => {
      console.log("nsf:", data);
      setActor(players.find(p => p.player_id === data.player_id))
      setNsf(true);
    }

    on("not_so_fast_jugada", handleNotiNSF);
    return () => {
      off("not_so_fast_jugada", handleNotiNSF);
    }
  },[players]);

  if(!nsf) return null;

  return (
    <div className="overlay" >
      <div className="NSFnotification">
        <h2> Not So Fast! </h2>
        <p>{actor?.player_name} cancelo la accion.</p>
        <div>
          <img src={actor?.player_avatar} alt={actor?.player_name} className="nsf_avatar_player"/>
          <p>{actor?.player_name}</p>
        </div>
        <button onClick={() => setNsf(false) } className="btn_cerrar_nsf"> Cerrar </button>
      </div>
    </div>
  )
}

export default NSFNotification;