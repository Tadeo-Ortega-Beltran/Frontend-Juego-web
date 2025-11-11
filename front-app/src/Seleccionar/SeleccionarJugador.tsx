import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "./SeleccionarJugador.css"
import Api from "../services/Api";
import NotSoFast from "../NotSoFastComponent/NotSoFast";

function SeleccionarJugador ({myPlayerID, players, myCards}) {
    const [selectPlayer, setSelectPlayer] = useState(false);
    const [setId, setSetId] = useState(0);
    const [gameId, setGameId] = useState(0);
    const [actorPlayer, setActorPlayer] = useState(null);
    const otherPlayers = players.filter((p) => p.player_id !== myPlayerID);

    const elegirJugadorSet = async (target_playerId) => {
        try {
            const request = {
                player_id: myPlayerID,
                game_id: gameId,
                set_id: setId,
                target_player_id: target_playerId,
            }
            const data = await Api.putData("elegir_jugador_set", request);
            setSelectPlayer(false);

        } catch (err) {
            console.log("error al seleccionar jugador:", err)
        }
    }

    useEffect(() => {

        const handleElegirJugador = (data) => {
            console.log("data_selec_player:", data);
            setSetId(data.set_id);
            setGameId(data.game_id);
            if(myPlayerID === data.actor_player_id){
                setSelectPlayer(true);
            } else {
                setActorPlayer(
                    players.find((p) => p.player_id === data.actor_player_id) || null
                )
                setSelectPlayer(false);
            }
        }

        const handleQuitarEspectador = () => {
            setActorPlayer(null);
            setSelectPlayer(false);
        }

        on("elegir_jugador_set", handleElegirJugador);
        on("elegir_secreto_set", handleQuitarEspectador);
        on("not_so_fast_jugada", handleQuitarEspectador);

        return () => {
            off("elegir_jugador_set", handleElegirJugador);
            off("elegir_secreto_set", handleQuitarEspectador);
        }
    }, [selectPlayer, actorPlayer, players]);

    // Si sos espectador, mostrás al jugador que está eligiendo
    if (actorPlayer !== null) {
        return (
        <div className="overlay">
            <div className="seleccionarJugador_espectador">
                <h2>{actorPlayer.player_name} está seleccionando un jugador</h2>
                <div className="jugadorCard">
                    <img
                    src={actorPlayer.player_avatar}
                    alt={actorPlayer.player_name}
                    className="jugadorAvatar"
                    />
                    <p className="jugadorNombre">{actorPlayer.player_name}</p>
                </div>
                <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} effect_type={"detective_set"}
                           setId={setId} actor_player_id={0} event_card_id={0} />
            </div>
        </div>
        );
    } 

    if (!selectPlayer && actorPlayer === null) return;

    return(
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
                            onClick={() => elegirJugadorSet(player.player_id)}
                        >
                            Elegir
                        </button>
                    </div>
                    ))}
                </div>
            </div>
        </div>
    )
}


export default SeleccionarJugador;
