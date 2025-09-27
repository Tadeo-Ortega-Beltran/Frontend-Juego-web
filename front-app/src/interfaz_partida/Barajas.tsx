import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import './Barajas.css';



function Barajas() {
    // MOCKING DE TODAS LA DATA NECESARIA ---------------
    const [ultimaCarta, setUltimaCarta] = useState('01');

    // aca iria la escucha del WS para actualizar la ultima carta
    
    return (
        <div id="barajas">
            <img id="draw" src="src/assets/cartas/deck_izq.png"/>
            <img id="last_card" src={`src/assets/cartas/${ultimaCarta}.png`}/>
        </div>
    )
}

export default Barajas;