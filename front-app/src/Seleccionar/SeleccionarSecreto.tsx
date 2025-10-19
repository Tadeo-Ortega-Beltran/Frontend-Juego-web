import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "./SeleccionarSecreto.css";
import Api from "../services/Api";

function SeleccionarSecreto({ myPlayerID, players }) {
    const [selectSecret, setSelectSecret] = useState(false);
    const [selectSecretEV, setSelectSecretEV] = useState(false);
    const [setId, setSetId] = useState(0);
    const [eventCardId, setEventCardId] = useState(0);
    const [gameId, setGameId] = useState(0);
    const [groupedSecrets, setGroupedSecrets] = useState({});
    const [verSecrets, setVerSecrets] = useState(false);

    const elegirSecretoSet = async (secretId) => {
        try {
            const request = {
                player_id: myPlayerID,
                game_id: gameId,
                set_id: setId,
                secret_id: secretId,
            };
            await Api.putData("elegir_secreto_set", request);
            setSelectSecret(false);
            setVerSecrets(false);
        } catch (err) {
            console.log("error al seleccionar jugador:", err);
        }
    };
   
    // cambiar datos y a q api se le pega 
    const elegirSecretoEvento = async (secretId) => {
        try {
            const request = {
                player_id: myPlayerID,
                game_id: gameId,
                secret_id: secretId,
                event_card_id :eventCardId,
            };
            await Api.putData("elegir_secreto_evento", request);
            setSelectSecretEV(false);
            setVerSecrets(false);
        } catch (err) {
            console.log("error al seleccionar jugador:", err);
        }
    };  

    // Función auxiliar para agrupar secretos por jugador
    const agruparPorJugador = (secrets) => {
        return secrets.reduce((acc, secret) => {
            if (!acc[secret.player_id]) acc[secret.player_id] = [];
            acc[secret.player_id].push(secret);
            return acc;
        }, {});
    };

    // Función auxiliar para obtener datos del jugador desde `players`
    const getPlayerInfo = (pid) => {
        const player = players.find((p) => p.player_id === Number(pid));
        return player || { player_name: `Jugador ${pid}`, player_avatar: "/avatars/default.png" };
    };

    useEffect(() => {
        const handleElegirSecreto = (data) => {
            let filtrados = [];
            setSelectSecretEV(false);
            if (data.set_name === "Hercule Poirot" || data.set_name === "Miss Marple") {
                if (myPlayerID === data.actor_player_id) {
                    filtrados = data.secrets.filter((s) => s.player_id !== myPlayerID && !s.revealed);
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setVerSecrets(false);
                    setGroupedSecrets(agruparPorJugador(filtrados));
                    setSelectSecret(true);
                }
            } 
            else if (data.set_name === "Parker Pyne") {
                if (myPlayerID === data.actor_player_id) {
                    filtrados = data.secrets.filter((s) => s.revealed);
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setVerSecrets(true);
                    setGroupedSecrets(agruparPorJugador(filtrados));
                    setSelectSecret(true);
                }
            } 
            else {
                if (myPlayerID === data.target_player_id) {
                    filtrados = data.secrets.filter(
                        (s) => s.player_id === data.target_player_id && !s.revealed
                    );
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setVerSecrets(true);
                    setGroupedSecrets(agruparPorJugador(filtrados));
                    setSelectSecret(true);
                }
            }
        };

        on("elegir_secreto_set", handleElegirSecreto);

        const handleElegirSecretoEv = (data) => {
            let filtrados = [];

            if (myPlayerID === data.actor_player_id) {
              filtrados = data.secrets.filter((s) => s.revealed);
              setVerSecrets(true);
              setEventCardId(data.event_card_id);
              setGameId(data.game_id);
              setSelectSecretEV(true);
              setGroupedSecrets(agruparPorJugador(filtrados));
            }
           

        };

        on("elegir_secreto_evento", handleElegirSecretoEv);

        return () => {
          off("elegir_secreto_set", handleElegirSecreto);
          off("elegir_secreto_evento", handleElegirSecretoEv);
        };
    }, []);

    if (!selectSecret && !selectSecretEV) return null;

    const playerIds = Object.keys(groupedSecrets);

    return (
        <div className="overlay">
            <div className="seleccionarSecreto">
                <p> Seleccionar Secreto </p>
                {playerIds.length === 0 ? (
                    <div className="noSecrets">
                        <p>No hay secretos Revelados</p>
                        <button
                            className="btnCerrar"
                            onClick={() => {
                                setSelectSecret(false);
                                setVerSecrets(false);
                            }}
                        >
                            Volver
                        </button>
                    </div>
                ) : (
                    <div className="secretos">
                        {playerIds.map((pid) => {
                            const { player_name, player_avatar } = getPlayerInfo(pid);
                            return (
                                <div key={pid} className="grupoJugador">
                                    <div className="jugadorHeader">
                                        <img src={`${player_avatar}`} alt={player_name} 
                                             className="avatarJugador" />
                                        <h3>{player_name}</h3>
                                    </div>
                                    <div className="cartasJugador">
                                        {groupedSecrets[pid].map((secret) => (
                                            <div key={secret.secret_id} className="secretCard">
                                                <img
                                                    src={
                                                        verSecrets
                                                            ? `/cartas/${secret.description}.png`
                                                            : "/cartas/5.png"
                                                    }
                                                    className="secretDesc"
                                                />
                                                <button
                                                    className="btnElegir"
                                                    onClick= {() => !selectSecretEV?
                                                        elegirSecretoSet(secret.secret_id)
                                                        :elegirSecretoEvento(secret.secret_id)
                                                    }
                                                >
                                                    Elegir
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default SeleccionarSecreto;
