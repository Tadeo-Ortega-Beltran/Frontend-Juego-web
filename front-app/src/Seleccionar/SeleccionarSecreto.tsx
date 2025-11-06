import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "./SeleccionarSecreto.css";
import Api from "../services/Api";
import NotSoFast from "../NotSoFastComponent/NotSoFast";

function SeleccionarSecreto({ myPlayerID, players, myCards}) {
    const [selectSecret, setSelectSecret] = useState(false);
    const [selectSecretEV, setSelectSecretEV] = useState(false);
    const [setId, setSetId] = useState(0);
    const [eventCardId, setEventCardId] = useState(0);
    const [gameId, setGameId] = useState(0);
    const [groupedSecrets, setGroupedSecrets] = useState({});
    const [verSecrets, setVerSecrets] = useState(false);
    const [actorPlayer, setActorPlayer] = useState(null);
    const [actorId, setActorId] = useState(0);
    const [eventSelect, setEventSelect] = useState(false);
    const [mostrarNSF, setMostrarNSF] = useState(false);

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
            console.log("data select secret:", data)
            let filtrados = [];
            setSelectSecretEV(false);
            setSetId(data.set_id);
            setGameId(data.game_id);

            if (data.set_name === "Hercule Poirot" || data.set_name === "Miss Marple") {
                if (myPlayerID === data.actor_player_id) {
                    filtrados = data.secrets.filter((s) => s.player_id !== myPlayerID && !s.revealed);
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setVerSecrets(false);
                    setGroupedSecrets(agruparPorJugador(filtrados));
                    setSelectSecret(true);
                    setMostrarNSF(false);
                } else {
                    setActorPlayer(
                        players.find((p) => p.player_id === data.actor_player_id) || null
                    );
                    setEventSelect(false);
                    setMostrarNSF(true);
                }
            } 
            else if (data.set_name === "Parker Pyne") {
                filtrados = data.secrets.filter((s) => s.revealed);

                // Si NO hay secretos revelados → no mostrar nada a nadie
                if (filtrados.length === 0) {
                    setActorPlayer(null);
                    setSelectSecret(false);
                    setSelectSecretEV(false);
                    setVerSecrets(false);
                    setMostrarNSF(false);
                    return;
                }
                if (myPlayerID === data.actor_player_id) {
                    setSetId(data.set_id);
                    setGameId(data.game_id);
                    setVerSecrets(true);
                    setGroupedSecrets(agruparPorJugador(filtrados));
                    setSelectSecret(true);
                    setMostrarNSF(false);
                } else {
                    setActorPlayer(
                        players.find((p) => p.player_id === data.actor_player_id) || null
                    );
                    setEventSelect(false);
                    setMostrarNSF(true);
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
                    setMostrarNSF(true);
                } else {
                    setActorPlayer(
                        players.find((p) => p.player_id === data.target_player_id) || null
                    );
                    setEventSelect(false);
                    if(myPlayerID === data.actor_player_id){
                        setMostrarNSF(false);
                    } else {
                        setMostrarNSF(true);
                    }
                }
            }
        };

        on("elegir_secreto_set", handleElegirSecreto);

        const handleElegirSecretoEv = (data) => {
            let filtrados = [];
            setActorId(data.actor_player_id);
            setEventCardId(data.event_card_id);
            setGameId(data.game_id);

            if (myPlayerID === data.actor_player_id) {
              filtrados = data.secrets.filter((s) => s.revealed);
              setVerSecrets(true);
              setEventCardId(data.event_card_id);
              setGameId(data.game_id);
              setSelectSecretEV(true);
              setGroupedSecrets(agruparPorJugador(filtrados));
              setMostrarNSF(false);
            } else {
                setActorPlayer(
                    players.find((p) => p.player_id === data.actor_player_id) || null
                )
                setEventSelect(true);
                setMostrarNSF(true);
            }
        };

        const handleQuitarEspectador = () => {
            setActorPlayer(null);
            setSelectSecret(false);
            setEventSelect(false);
            setMostrarNSF(false);
        }

        on("elegir_secreto_evento", handleElegirSecretoEv);
        on("revelar_secreto", handleQuitarEspectador);
        on("ocultar_secreto", handleQuitarEspectador);
        on("robar_secreto", handleQuitarEspectador);
        on("robar_secreto_evento", handleQuitarEspectador);
        on("elegir_jugador_evento", handleQuitarEspectador);
        on("not_so_fast_jugada", handleQuitarEspectador)

        return () => {
          off("elegir_secreto_set", handleElegirSecreto);
          off("elegir_secreto_evento", handleElegirSecretoEv);
          off("revelar_secreto", handleQuitarEspectador);
          off("ocultar_secreto", handleQuitarEspectador);
          off("robar_secreto", handleQuitarEspectador);
          off("robar_secreto_evento", handleQuitarEspectador);
          off("not_so_fast_jugada", handleQuitarEspectador);
        };
    }, [actorPlayer, selectSecret, selectSecretEV, players, eventSelect, setId]);

    const playerIds = Object.keys(groupedSecrets);

    if (actorPlayer !== null) {
        return (
            <div className="overlay">
                <div className="seleccionarSecreto_espectador">
                    { eventSelect ? (<h2>Se jugo la carta And Then There Was One More</h2>) : (null) }
                    <h2>{actorPlayer.player_name} está seleccionando un secreto...</h2>
                    <div className="jugadorCard">
                        <img
                            src={actorPlayer.player_avatar}
                            alt={actorPlayer.player_name}
                            className="jugadorAvatar"
                        />
                        <p className="jugadorNombre">{actorPlayer.player_name}</p>
                    </div>
                    { (mostrarNSF) ? ( !eventSelect ? (
                        <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} 
                                                effect_type={"detective_set"} setId={setId} actor_player_id={0}
                                                event_card_id={0} />
                        ) : (
                        <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId} 
                                            effect_type={"event"} setId={0} actor_player_id={actorId}
                                            event_card_id={eventCardId} />
                        )) : (null) }
                </div>
            </div>
        );
    }   

    if (!selectSecret && !selectSecretEV && actorPlayer === null) return null;

    return (
        <div className="overlay">
            <div className="seleccionarSecreto">
                <p> Seleccionar Secreto </p>
                <div className="secretos">
                    { (mostrarNSF) ? <NotSoFast myCards={myCards} myPlayerId={myPlayerID} gameId={gameId}
                                                effect_type={"detective_set"} setId={setId} actor_player_id={0}
                                                event_card_id={0} /> : (null) }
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
            </div>
        </div>
    );
}

export default SeleccionarSecreto;
