import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "../Seleccionar/SeleccionarJugador.css";
import Api from "../services/Api";
import { type Player } from "../interfaz_partida/InterfazPartida"; 

function SeleccionarJugadorEvento({
  myPlayerID,
  players,
  gameId,
  //setDescarteCompleto,
}: {
  myPlayerID: number;
  players: Player[];
  gameId: number;
  //setDescarteCompleto: (completo: boolean) => void;
}) {
  const [selectPlayer, setSelectPlayer] = useState(false);
  const [eventSecretId, setEventSecretId] = useState<number | null>(null);
  const [eventCardId, setEventCardId] = useState<number | null>(null);
  const [ownIncluded, setOwnIncluded] = useState(false);
  const otherPlayers = ownIncluded? players : players.filter((p) => p.player_id !== myPlayerID);

  const elegirJugadorEvento = async (target_playerId) => {
    try {
      const request = {
        player_id: myPlayerID,
        game_id: gameId,
        target_player_id: target_playerId,
        secret_id: eventSecretId,
        event_card_id: eventCardId,
      };
      await Api.putData(`elegir_jugador_evento`, request);
      setSelectPlayer(false);
    } catch (err) {
      console.log("error al seleccionar jugador (evento):", err);
    }
  };

  useEffect(() => {
    // 5. Nuevo handler que escucha el evento correcto
    const handleElegirJugadorEvento = (data: any) => {
      if (myPlayerID === data.actor_player_id) {
        if(data.secret_id) {
          setEventSecretId(data.secret_id);
          setEventCardId(data.event_card_id);
          if(data.event_name === "and_then_there_was_one_more_choose_player") {
            setOwnIncluded(true);
          } else {
            setOwnIncluded(false);
          }
        }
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
                // 8. El botón llama a la nueva función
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
