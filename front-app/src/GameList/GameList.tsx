import { useEffect, useState } from "react";
import "./GameList.css"
import { on, off } from "../services/Websocket";
import Api from "../services/Api";

interface Game {
    game_id: number;
    name: string;
    cant_players: number;
    max_players: number;
    min_players: number;
}

function GameList ( {setScreen, setGameId} ) {

    const [games, setGames] = useState<Game[]>([]);

    /*let partidas = [{game_id: 1, name: "partida 1", cant_players: 3, max_players: 2, min_players: 2},
                {game_id: 2, name: "partida 2", cant_players: 2, max_players: 5, min_players: 2},
                {game_id: 3, name: "partida 3", cant_players: 6, max_players: 6, min_players: 2}
    ]*/

    const getGames = async () => {
        try {
            const data = await Api.getData("partidas");
            setGames(data);
        } catch (err) {
            console.error("Error al traer partidas:", err);
        }
    };

    useEffect(() => {
        getGames()

        const handleMessage = (datos) => {
            // console.log("mensaje recibido", datos);
            // agregar nueva paritda
            setGames((prev) => [...prev, datos]);
        }

        const handleUnirse = (datos) => {
            setGames((prev) =>
                prev.map((game) =>
                    game.game_id === datos.game_id
                    ? { ...game, cant_players: datos.player_count }
                    : game
                )
            );
        }

        const handleIniciar = (datos) => {
            setGames((prev) => prev.filter((game) => game.game_id !== datos.game_id));
        };

        // Escuchar websocket
        on("partida_creada", handleMessage);
        on("jugador_entro_lista", handleUnirse);
        on("partida_empieza", handleIniciar);

        return () => {
            off("partida_creada", handleMessage);
            off("jugador_entro_lista", handleUnirse);
            off("partida_empieza", handleIniciar);
        }
    }, []);

    const joinGame = (gameID) => {
        setGameId(gameID);
        // console.log(`Unirse a la partida con id: ${gameId}`);
        setScreen("form_unirse_partida")
    };

    return (
        <div className="listgame_container">
            <h2 className="tittle_list">Partidas</h2>
            {games.length === 0 && <p className="notGames">No hay partidas disponibles</p>}
            <div className="game_buttons">
                {games
                .filter((game) => game.cant_players < game.max_players)
                .map((game) => (
                <button
                    key={game.game_id}
                    onClick={() => joinGame(game.game_id)}
                    className="game_button"
                >
                    Partida {game.game_id} | jugadores: {game.cant_players}/{game.max_players}
                </button>
                ))}
            </div>
        </div>

    )
}

export default GameList;