import { useState, useEffect } from 'react';
import { on, off } from '../services/Websocket';
import './Barajas.css';
import SetActual from '../SetActual/SetActual';


function Barajas() {

    const [ultimaCarta, setUltimaCarta] = useState(1);

    useEffect(() => {
        // Handler para el evento jugador_descarta
        const handleJugadorDescarta = (payload: any) => {
            console.log("descarte: ", payload)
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
            <SetActual />
            <img id="draw" src="/cartas/deck_izq.png" alt="mazo"/>
            <img id="last_card" src={`/cartas/${ultimaCarta}.png`} alt="última carta"/>
        </div>
    )
}

export default Barajas;