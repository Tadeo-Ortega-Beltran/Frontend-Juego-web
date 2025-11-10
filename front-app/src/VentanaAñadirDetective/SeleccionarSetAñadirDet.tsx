import { useState, useEffect } from "react";
import { on, off } from "../services/Websocket";
import "./SeleccionarSetAñadirDet.css";
import Api from "../services/Api";
import NotSoFast from "../NotSoFastComponent/NotSoFast";

function SeleccionarSetAñadirDet ({myPlayerID, players, setDescarteCompleto, myCards}) {
  const [elegirSet, setElegirSet] = useState(false);
  const [sets, setSets] = useState([]);
  const [gameId, setGameId] = useState(0);
  const [cardId, setCardId] = useState(0);
  const [eventType, setEventType] = useState("");
  const [actorPlayer, setActorPlayer] = useState(null);
  const [actorId, setActorId] = useState(0);

  const elegirSetClick = (playerId, setId) => {
    try {
      const request = {
        player_id: myPlayerID,
        game_id: gameId,
        set_id: setId,
        event_type: eventType,
        card_id: cardId
      }
      Api.putData("elegir_set_evento", request);
      setDescarteCompleto(true);
      setElegirSet(false);
    } catch (err) {
      console.log("error al elegir set:", err)
    }
  }

  useEffect(() => {
    const handleElegirSet = (data) => {
      console.log("sets recibidos por WS:", data.sets); // <-- aquí el log
      setActorId(data.actor_player_id);
      setCardId(data.card_id);
      setGameId(data.game_id);
      const payload = data.datos ?? data;
      // Normaliza event_type para comparar
      const normalizedEventType = (payload.event_type || "").replace(/\s+/g, "_").toLowerCase();
      if (normalizedEventType !== "add_card_to_set") return;
      if(myPlayerID === data.actor_player_id){
        setSets(data.sets);
        setGameId(data.game_id);
        setCardId(data.card_id);
        setEventType(data.event_type);
        setElegirSet(true);
      } else {
        setSets(data.sets);
        setActorPlayer(
            players.find((p) => p.player_id === data.actor_player_id) || null
        );
      }
    }
    const handleQuitarEspectador = () => {
      setActorPlayer(null);
    }

    on("elegir_set", handleElegirSet);
    on("elegir_jugador_set", handleQuitarEspectador);
    on("elegir_secreto_set", handleQuitarEspectador);
    return () => {
      off("elegir_set", handleElegirSet);
      off("elegir_jugador_set", handleQuitarEspectador);
      off("elegir_secreto_set", handleQuitarEspectador);
    }
  }, [myPlayerID, players]);

  if(!elegirSet && actorPlayer === null) return;

  if (actorPlayer !== null) {
    if(sets.length === 0) return null;
    return (
    <div className="overlay">
        <div className="seleccionarSet_espectador">
        <p> Se está añadiendo un detective a un Set Existente </p>
        <h2>{actorPlayer.player_name} está seleccionando un Set</h2>
        <div className="jugadorCard">
            <img
            src={actorPlayer.player_avatar}
            alt={actorPlayer.player_name}
            className="jugadorAvatar"
            />
            <p className="jugadorNombre">{actorPlayer.player_name}</p>
        </div>
        <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"event"}
                      setId={0} actor_player_id={actorId} event_card_id={cardId}/>
        </div>
    </div>
    );
  } 

  return (
    <div className="overlay">
      <div className="seleccionarSet">
        <h2>Seleccionar Set</h2>

        {(sets.length !== 0) ? 
          (<div className="jugadores_elegir_set">
            {players
              // .filter((player) => player.player_id !== myPlayerID)
              .map((player) => (
              <div key={player.player_id} className="jugadorCard_elegir_set">
                <img
                  src={player.player_avatar}
                  alt={player.player_name}
                  className="jugadorAvatar_elegir_set"
                />
                <p className="jugadorNombre_elegir_set">{player.player_name}</p>

                {/* Sets que pertenecen a este jugador */}
                <div className="setsJugador">
                  {sets
                    .filter((s) => s.owner_player_id === player.player_id)
                    .map((set) => (
                      <div key={set.set_id} className="setCard">
                        <div className="cartasSet_elegir_set">
                          {set.cards.map((card) => (
                            <div key={card.card_id} className="carta_select_set">
                              <img
                                src={`/cartas/${card.description}.png`}
                                alt={card.description}
                                className="imgCarta"
                              />
                            </div>
                          ))}
                        </div>
                        <button
                          className="btnElegir_set"
                          onClick={() => elegirSetClick(player.player_id, set.set_id)}
                        >
                          Elegir este set
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>) :
            (<div className="overlay">
              <div className="seleccionarSet">
                <h2>No se bajaron sets</h2>
                <button
                  className="btnElegir"
                  onClick={() => {
                    setDescarteCompleto(true);
                    setElegirSet(false);
                  }}
                >
                  Volver
                </button>
              </div>
            </div>)
          }
      </div>
    </div>
  );
}

export default SeleccionarSetAñadirDet;