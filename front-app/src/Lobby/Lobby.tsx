import { useEffect, useState } from "react";
import Api from "../services/Api";
import { on, off } from "../services/Websocket";
import "./Lobby.css";

const avatars = import.meta.glob("../assets/avatar/*.{png,jpg,jpeg,svg}", { eager: true });

function Lobby({player, gameId, setScreen}) {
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
            console.log("error al traer datos lobby:", err);
        }
    }

    const iniciarPartida = (() => {
        try {
            Api.putData(`iniciar_partida/${gameId}`, {});
            setScreen("lobby");
        } catch (err) {
            console.log("error al iniciar:", err);
        }
    });

    useEffect(() => {
        // setPlayers([player]);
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
            // console.log("iniciarrrr");
            setScreen("interfaz_partida");
        })

        on("jugador_entro_lobby", handleJugadorSeUnio);
        on("partida_empieza", handleIniciar);
        return () => {
            off("jugador_entro_lobby", handleJugadorSeUnio);
            off("partida_empieza", handleIniciar);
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
                    <button className="iniciar_partida_btn" 
                            onClick={() => iniciarPartida()} 
                            disabled={players.length < min}> 
                        Iniciar Partida 
                    </button>
                  ) : (
                    <p> Espera a que el host inicie la partida...</p>
                  )  
                }
            </div>
        </div>
    )
}

export default Lobby;