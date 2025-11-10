import { useState, useEffect } from "react"
import { on, off } from "../services/Websocket";
import "./SetActual.css"

export interface Card {
  card_id: number;
  card_type?: string;
  description: string;
  discarded?: boolean;
}

function SetActual () {
    const [cards, setCards] = useState<Card[]>([]);
    const [playerName, setPlayerName] = useState("");

    useEffect(() =>{

        const handleSetBajado = ((data) => {
            setCards(data.set_cards)
        });

        const handleDevolver = (data) => {
            setCards([]);
        }
        
        on("set_creado", handleSetBajado);
        on("set_devuelto", handleDevolver)

        return () => {
            off("set_creado", handleSetBajado);
            off("set_devuelto", handleDevolver);
        }
    }, []);

    return(
        <div className="setContainer">
            <p className="tittle_set_actual"> Set Bajado </p>
            { (cards.length !== 0) ? (cards.map(card => (
                <img
                key={card.card_id}
                src={`/cartas/${card.description}.png`}
                alt={`Card ${card.description}`}
                className={`carta`}
                />
            ))) : (<p> no hay set detective en juego </p>) }
        </div>
    );
};

export default SetActual;