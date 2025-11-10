import { useState, useEffect } from "react"
import { on, off } from "../services/Websocket";
import { loadSession, saveSession } from "../services/Session";
import "./SetActual.css"

export interface Card {
  card_id: number;
  card_type?: string;
  description: string;
  discarded?: boolean;
}

function SetActual () {
    const initialCards = (() => {
        const sess = loadSession();
        const snap = sess?.snapshot || {};
        return Array.isArray(snap?.last_set_cards) ? snap.last_set_cards : [];
    })();
    const [cards, setCards] = useState<Card[]>(initialCards);
    const [playerName, setPlayerName] = useState("");

    useEffect(() =>{

        const handleSetBajado = ((data) => {
            setCards(data.set_cards)
            const sess = loadSession();
            const snap = sess?.snapshot || {};
            saveSession({ snapshot: { ...snap, last_set_cards: data.set_cards } });
        });
        
        on("set_creado", handleSetBajado);
        on("set_bajado", handleSetBajado);
        on("set_jugado", handleSetBajado);

        return () => {
            off("set_creado", handleSetBajado);
            off("set_bajado", handleSetBajado);
            off("set_jugado", handleSetBajado);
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