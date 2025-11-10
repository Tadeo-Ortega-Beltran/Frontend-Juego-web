import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "../Seleccionar/SeleccionarJugador.css";
import Api from "../services/Api";
import NotSoFast from "../NotSoFastComponent/NotSoFast";
import { type Card, type Player } from "../interfaz_partida/InterfazPartida"; 

function SeleccionarJugadorEvento({
  myPlayerID,
  players,
  gameId,
  myCards
}: {
  myPlayerID: number;
  players: Player[];
  gameId: number;
  myCards: Card[];
}) {
  const [selectPlayer, setSelectPlayer] = useState(false);
  const [eventSecretId, setEventSecretId] = useState<number | null>(null);
  const [eventCardId, setEventCardId] = useState<number | null>(null);
  const [ownIncluded, setOwnIncluded] = useState(false);
  const otherPlayers = ownIncluded? players : players.filter((p) => p.player_id !== myPlayerID);
  const [actorPlayer, setActorPlayer] = useState(null);
  const [actorId, setActorId] = useState(0);
  const [messageEvent, setMessageEvent] = useState("");
  const [mostrarNSF, setMostrarNSF] = useState(false);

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
      setEventSecretId(null);
      setEventCardId(null);
      setOwnIncluded(false);
      setMostrarNSF(false);
    } catch (err) {
      console.log("error al seleccionar jugador (evento):", err);
    }
  };

  useEffect(() => {
    const handleElegirJugadorEvento = (data: any) => {
      console.log("data", data);
      setActorId(data.actor_player_id);
      setEventCardId(data.event_card_id ?? null);
      if(data.event_name === "Cards off the table") {
        setMessageEvent("Cards off the table");
        setMostrarNSF(false);
      }
      if(data.event_name === "and_then_there_was_one_more_choose_player") {
        setMessageEvent("And Then There Was One More");
        setMostrarNSF(true);
      }
      if (data.event_name === "point_your_suspicions"){
        setMessageEvent("Point your suspicions");
        setEventSecretId(data.secret_id);
        setEventCardId(data.event_card_id ?? null);
        setSelectPlayer(true);
      }
      else if (myPlayerID === data.actor_player_id) {
        if(data.secret_id) {
          setEventSecretId(data.secret_id);
          setEventCardId(data.event_card_id ?? null);
          if(data.event_name === "and_then_there_was_one_more_choose_player") {
            setOwnIncluded(true);
          } else {
            setOwnIncluded(false);
          }
        }
        setSelectPlayer(true);
      } else {
        const actor = players.find((p) => p.player_id === data.actor_player_id) || null;
        setActorPlayer(actor);
      }
    };

    const handleQuitarEspectador = () => {
        setActorPlayer(null);
        setSelectPlayer(false);
        setEventSecretId(null);
        setEventCardId(null);
        setOwnIncluded(false);
    }

    on("elegir_jugador_evento", handleElegirJugadorEvento);
    on("jugador_descarta", handleQuitarEspectador);
    on("not_so_fast_jugada", handleQuitarEspectador);

    return () => {
      off("elegir_jugador_evento", handleElegirJugadorEvento);
    };
  }, [myPlayerID,players, messageEvent]);

  if (actorPlayer !== null) {
        return (
          <div className="overlay">
            <div className="seleccionarJugador_espectador">
              <h2>Se jugo {messageEvent}</h2>
              <h2>{actorPlayer.player_name} está seleccionando un jugador</h2>
              <div className="jugadorCard">
                <img
                src={actorPlayer.player_avatar}
                alt={actorPlayer.player_name}
                className="jugadorAvatar"
                />
                <p className="jugadorNombre">{actorPlayer.player_name}</p>
              </div>
              { mostrarNSF ? <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"event"} 
                         event_card_id={eventCardId} actor_player_id={actorId} setId={0} /> : (null) }
            </div>
          </div>
        );
  } 

  if (!selectPlayer && actorPlayer === null) return null;

  return (
    <div className="overlay">
      <div className="seleccionarJugador">
        <h2>Seleccionar Jugador</h2>
        { (messageEvent === "Point your suspicions") ? 
            <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"event"} 
                         event_card_id={eventCardId} actor_player_id={actorId} setId={0} /> : (null)
        }
        <div className="jugadores">
          { (messageEvent === "Point your suspicions") ? 
            <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"event"} 
                         event_card_id={eventCardId} actor_player_id={actorId} setId={0} /> : (null)
          }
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