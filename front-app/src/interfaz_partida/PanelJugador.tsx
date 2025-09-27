import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import './PanelJugador.css';



function PanelJugador({ miTurno }: { miTurno: boolean }) {

    // aca iria la escucha del WS para ver las siguientes cosas
        // si es mi turno
        // si ya descarté cartas
    
    const [descarteCompleto, setDescarteCompleto] = useState(false);
    return (
        <div id="panel">
            {miTurno && <div id="controles">
                <div id="aviso_turno"><p>ES TU TURNO</p></div>
                {!descarteCompleto! && <button>DESCARTAR</button>}
                {descarteCompleto &&<button id="boton_terminar_turno">TERMINAR TURNO</button>}
            </div>}
            <div id="cartas_mano"></div>
            <div id="secretos"></div>
        </div>
    )
}

export default PanelJugador;