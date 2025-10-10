import { useState, useEffect } from 'react';
import { on, off } from '../services/Websocket';
import type { Card } from './InterfazPartida.tsx' 
import './Barajas.css';


function Barajas({
  draft_cards,
} : {
  draft_cards:Card[];
}){

    const [ultimaCarta, setUltimaCarta] = useState(1);

    useEffect(() => {
        // Handler para el evento jugador_descarta
        const handleJugadorDescarta = (payload: any) => {
            if (payload.discarded_cards && payload.discarded_cards.length > 0) {
                const ultimaCarta_v = payload.discarded_cards[payload.discarded_cards.length - 1];
                setUltimaCarta(ultimaCarta_v.description);
            }
        };
        // Suscribirse al evento
        on("jugador_descarta", handleJugadorDescarta);
        // Cleanup al desmontar
        return () => {
            off("jugador_descarta", handleJugadorDescarta);
        };
    }, [setUltimaCarta, ultimaCarta]);
    
    return (
        <div id="barajas">
            <img id="draw" src="/cartas/deck_izq.png" alt="mazo"/>    
            {draft_cards.map(card => (
            <img
              id={`draft_cards_${card.card_id}`}
              key={card.card_id}
              className={`carta_draft`}
              src={`/cartas/${card.description}.png`}
              alt={`Carta ${card.description}`}
              //onClick={() => toggleCardSelection(card.card_id)} // seleccionar carta al hacer click
            />
            ))}
            <img id="last_card" src={`/cartas/${ultimaCarta}.png`} alt="última carta"/>
        </div>
    )
}

export default Barajas;
