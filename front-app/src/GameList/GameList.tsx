import { useEffect, useState } from "react";
import "./GameList.css"
import { on, off } from "../services/Websocket";
import Api from "../services/Api";

function GameList () {

    const [games, setGames] = useState([{id: 0, name: "", cant_players: 0}]);

    let partidas = [{id: 1, name: "partida 1", cant_players: 3},
                {id: 2, name: "partida 2", cant_players: 2},
                {id: 3, name: "partida 3", cant_players: 6}
    ]

    const getGames = async () => {
        try {
            const data = await Api.getData("partidas", {}); // Usando getData
            setGames(data);
        } catch (err) {
            console.error("Error al traer partidas:", err);
        }
    };

    useEffect(() => {
        getGames()

        const handleMessage = (datos: any) => {
            console.log("mensaje recibido", datos);
            // agregar nueva paritda
        }
        // Escuchar websocket
        on("partida_creada",handleMessage);

        setGames(partidas);

        return () => {
            off("partida_creada", handleMessage);
        }
    }, []);

    const joinGame = (gameId) => {
        console.log(`Unirse a la partida con id: ${gameId}`);
        // usar endpoint de unir a partida
    };

    return (
        <div className="listgame_container">
            {games.length === 0 && <p className="notGames">No hay partidas disponibles</p>}
            <div className="game_buttons">
                {games.map((game) => (
                <button
                    key={game.id}
                    onClick={() => joinGame(game.id)}
                    className="game_button"
                >
                    {game.name} players: {game.cant_players}/6
                </button>
                ))}
            </div>
        </div>

    )
}

export default GameList;