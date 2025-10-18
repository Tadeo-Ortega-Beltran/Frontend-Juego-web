import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "../Seleccionar/SeleccionarJugador.css";
import Api from "../services/Api";
import { type Player } from "../interfaz_partida/InterfazPartida"; 

function SeleccionarJugadorEvento({
  myPlayerID,
  players,
  gameId,
}: {
  myPlayerID: number;
  players: Player[];
  gameId: number;
}) {
  const [selectPlayer, setSelectPlayer] = useState(false);
  const otherPlayers = players.filter((p) => p.player_id !== myPlayerID);

  const elegirJugadorEvento = async (target_playerId) => {
    try {
      const request = {
        player_id: myPlayerID,
        game_id: gameId,
        target_player_id: target_playerId,
      };
      await Api.putData(`elegir_jugador_evento`, request);
      setSelectPlayer(false);
    } catch (err) {
      console.log("error al seleccionar jugador (evento):", err);
    }
  };

  useEffect(() => {
    const handleElegirJugadorEvento = (data: any) => {
      if (myPlayerID === data.actor_player_id) {
        setSelectPlayer(true);
      }
    };

    on("elegir_jugador_evento", handleElegirJugadorEvento);

    return () => {
      off("elegir_jugador_evento", handleElegirJugadorEvento);
    };
  }, [myPlayerID]);

  if (!selectPlayer) return null;

  return (
    <div className="overlay">
      <div className="seleccionarJugador">
        <h2>Seleccionar Jugador</h2>
        <div className="jugadores">
          {otherPlayers.map((player) => (
            <div key={player.player_id} className="jugadorCard">
              <img
                src={player.player_avatar}
                alt={player.player_name}
                className="jugadorAvatar"
              />
              <p className="jugadorNombre">{player.player_name}</p>
              <button
                className="btnElegir"
                onClick={() => elegirJugadorEvento(player.player_id)}
              >
                Elegir
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SeleccionarJugadorEvento;