import { useEffect, useState } from "react";
import Api from "../services/Api";
import { on, off } from "../services/Websocket";
import { persistScreen, loadSession } from "../services/Session";
import "./Lobby.css";

const avatars = import.meta.glob("../assets/avatar/*.{png,jpg,jpeg,svg}", { eager: true });

function Lobby({player, gameId, setScreen, wsId}) {
    const [players, setPlayers] = useState<any[]>([]);
    const [max, setMax] = useState(6);
    const [min, setMin] = useState(2);
    const [hostId, setHostId] = useState(0);

    const getGame = async () => {
        try{
            const data = await Api.getData(`partida/${gameId}/lobby`);
            // console.log("data lobby:", data);
            setPlayers(data.players);
            setMax(data.max_players);
            setMin(data.min_players);
            setHostId(data.host_id);
        } catch (err) {
            console.error("error al traer datos lobby:", err);
        }
    }

    const iniciarPartida = (() => {
        try {
            Api.putData(`iniciar_partida/${gameId}`, {});
            // Pantalla se mantendrá en lobby hasta evento de inicio que la mueve
            persistScreen("lobby");
            setScreen("lobby");
        } catch (err) {
            console.error("error al iniciar:", err);
        }
    });

    const abandonarPartida = () => {
        try {
            Api.deleteData(`abandonar_partida/${player.player_id}/${wsId}`, {});
            persistScreen("homepage");
            setScreen("homepage");
        } catch (err) {
            console.error("error al abandonar", err);
        }
    }

    useEffect(() => {
        // setPlayers([player]);
        // Validar que la sesión pertenezca a esta pestaña (isolation per-tab)
        const sess = loadSession();
        if (sess?.gameId !== gameId || sess?.playerId !== player?.player_id) {
            // No forzar nada, pero evitar reusar datos de otra pestaña
        }
        getGame();

        const handleJugadorSeUnio = ((data) => {
            let data_player = {
                player_id: data.player_id,
                name: data.player_name,
                avatar: data.player_avatar
            }
            setPlayers((prev) => [...prev, data_player]);
        });

        const handleIniciar = ((data) => {
            persistScreen("interfaz_partida");
            setScreen("interfaz_partida");
        });

        const handleCancelarPartida = (data) => {
            // console.log("cancelar", data)
            alert("Se cancelo la partida vuelves a la lista.")
            setScreen("homepage");
        }

        const handleJugadorAbandona = (data) => {
            alert(data.exit_player_name + " ha abandonado la partida.");

            setPlayers((prevPlayers) => 
                prevPlayers.filter(p => p.player_id !== data.exit_player_id)
            );
        };

        on("jugador_entro_lobby", handleJugadorSeUnio);
        on("partida_empieza", handleIniciar);
        on("partida_cancelada", handleCancelarPartida);
        on("jugador_abandona_lobby", handleJugadorAbandona);
        return () => {
            off("jugador_entro_lobby", handleJugadorSeUnio);
            off("partida_empieza", handleIniciar);
            off("partida_cancelada", handleCancelarPartida);
            off("jugador_abandona_lobby", handleJugadorAbandona);
        }
    }, []);

    return(
        <div className="container_lobby_general">
            <h1 className="lobby_tittle"> SALA DE ESPERA </h1>
            <div className="container_lobby">
                <div className="player_container">
                    {players.map((player_i, index) => (
                        <div key={index} className="player_perfil">
                            <div className="avatar">
                                <img
                                    src={ player_i.avatar 
                                          ? avatars[`../assets/avatar/` + player_i.avatar.split("/").pop()]?.default || 
                                            avatars["../assets/avatar/0.jpg"].default
                                          : avatars["../assets/avatar/0.jpg"].default } 
                                    alt={player_i.name}
                                />
                            </div>
                            <p className="player_name">{player_i.name || "Jugador"}</p>
                        </div>
                    ))}
                </div>
                <h2 className="lobby_info"> Jugadores Conectados: {players.length}/{max} </h2>
                <h2> Minimo de Jugadores: {min} </h2>
                { player.player_id == hostId ? (
                    <div className="btns_lobby">
                        <button className="iniciar_partida_btn" 
                                onClick={() => iniciarPartida()} 
                                disabled={players.length < min}> 
                            Iniciar Partida 
                        </button>
                        <button className="abandonar_partida" onClick={() => abandonarPartida()}>
                            Cancelar Partida   
                        </button>
                    </div>
                  ) : (
                    <div className="info_lobby">
                        <p> Espera a que el host inicie la partida...</p>
                        <button className="abandonar_partida" onClick={() => abandonarPartida()}>
                            Abandonar Partida   
                        </button>
                    </div>
                  )  
                }
            </div>
        </div>
    )
}

export default Lobby;