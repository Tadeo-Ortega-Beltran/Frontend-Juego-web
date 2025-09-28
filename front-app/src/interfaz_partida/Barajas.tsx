import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import './Barajas.css';



function Barajas() {
    // MOCKING DE TODAS LA DATA NECESARIA ---------------
    const [ultimaCarta, setUltimaCarta] = useState(1);

    useEffect(() => {
    // Handler para el evento jugador_descarta
    const handleJugadorDescarta = (payload: any) => {
        if (payload.deck_d && payload.deck_d.length > 0) {
        const ultimaCarta = payload.deck_d[payload.deck_d.length - 1];
        setUltimaCarta(ultimaCarta);
        }
    };
    // Suscribirse al evento
    on("jugador_descarta", handleJugadorDescarta);
    // Cleanup al desmontar
    return () => {
        off("jugador_descarta", handleJugadorDescarta);
    };
    }, [setUltimaCarta]);
    
    return (
        <div id="barajas">
            <img id="draw" src="src/assets/cartas/deck_izq.png"/>
            <img id="last_card" src={`src/assets/cartas/${ultimaCarta}.png`}/>
        </div>
    )
}

export default Barajas;