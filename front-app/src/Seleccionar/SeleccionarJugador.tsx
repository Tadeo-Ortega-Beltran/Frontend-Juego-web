import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "./SeleccionarJugador.css"
import Api from "../services/Api";

function SeleccionarJugador ({myPlayerID, players}) {
    const [selectPlayer, setSelectPlayer] = useState(false);
    const [setId, setSetId] = useState(0);
    const [gameId, setGameId] = useState(0);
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
            if(myPlayerID === data.actor_player_id){
                setSelectPlayer(true);
                setSetId(data.set_id);
                setGameId(data.game_id);
            }
        }

        on("elegir_jugador_set", handleElegirJugador);

        return () => {
            off("elegir_jugador_set", handleElegirJugador);
        }
    }, [selectPlayer]);

    if (!selectPlayer) return;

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
