import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "./SeleccionarSecreto.css"
import Api from "../services/Api";

function SeleccionarSecreto ({myPlayerID}) {
    const [selectSecret, setSelectSecret] = useState(false);
    const [setId, setSetId] = useState(0);
    const [gameId, setGameId] = useState(0);
    const [secrets, setSecrets] = useState([]);
    const [mySecrets, setMySecrets] = useState(false);

    const elegirSecretoSet = async (secretId) => {
        try {
            const request = {
                player_id: myPlayerID,
                game_id: gameId,
                set_id: setId,
                secret_id: secretId,
            }
            const data = await Api.putData("elegir_secreto_set", request);
            setSelectSecret(false);
            setMySecrets(false);
        } catch (err) {
            console.log("error al seleccionar jugador:", err)
        }
    }

    useEffect(() => {

        const handleElegirSecreto = (data) => {
            console.log("data:", data);
            if(data.set_name === "Hercule Poirot" || data.set_name === "Miss Marple"){
                if(myPlayerID === data.actor_player_id){
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setSecrets(data.secrets.filter((s) => s.player_id === data.target_player_id));
                    setSelectSecret(true);
                }
            } 
            if (data.set_name === "Parker Pyne") {
                if(myPlayerID === data.actor_player_id) {
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setSecrets(data.secrets
                                    .filter((s) => s.player_id !== myPlayerID)
                                    .filter((s) => s.revealed));
                    setMySecrets(true);
                    setSelectSecret(true);
                }
                
            } else {
                if(myPlayerID === data.target_player_id) {
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setSecrets(data.secrets.filter((s) => s.player_id === data.target_player_id));
                    setMySecrets(true);
                    setSelectSecret(true);
                }
            }
        }

        on("elegir_secreto_set", handleElegirSecreto );

        return () => {
            off("elegir_secreto_set", handleElegirSecreto);
        }
    }, [selectSecret]);

    if (!selectSecret) return;

    return(
        <div className="overlay">
            <div className="seleccionarSecreto">
                {secrets.length === 0 ? (
                    <div className="noSecrets">
                        <p>No hay secretos Revelados</p>
                        <button
                            className="btnCerrar"
                            onClick={() => {
                                setSelectSecret(false);
                                setMySecrets(false);
                            }}
                        >
                            Volver
                        </button>
                    </div>
                ) : (
                    <div className="secretos">
                        {secrets.map((secret) => (
                            <div key={secret.secret_id} className="secretCard">
                                <img
                                    src={mySecrets ? `/cartas/${secret.description}.png` : '/cartas/5.png'}
                                    className="secretDesc"
                                />
                                <button
                                    className="btnElegir"
                                    onClick={() => elegirSecretoSet(secret.secret_id)}
                                >
                                    Elegir
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}


export default SeleccionarSecreto;