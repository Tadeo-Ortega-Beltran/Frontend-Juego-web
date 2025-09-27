import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import './PanelJugador.css';



function PanelJugador({
  miTurno,
  myCards,
  mySecrets
}: {
  miTurno: boolean;
  myCards: string[];
  mySecrets: string[];
}) {

    const [descarteCompleto, setDescarteCompleto] = useState(false);
    const tieneAsesinoComplice = mySecrets.includes("03") || mySecrets.includes("04");

    // aca iria la escucha del WS para ver las siguientes cosas
        // si es mi turno
        // si ya descarté cartas
        
    return (
        <div id="panel">
            <div id="turno_holder">
                {miTurno && <div id="controles">
                    <div id="aviso_turno"><p>ES TU TURNO:</p></div>
                    {!descarteCompleto! && <button>DESCARTAR</button>}
                    {descarteCompleto &&<button id="boton_terminar_turno">TERMINAR TURNO</button>}
                </div>}
            </div>
            <div id="cartas_mano">
            {myCards.map(id => (
                <img
                key={id}
                className={`carta_mano${miTurno ? " carta_mano_mi_turno" : ""}`}
                src={`src/assets/cartas/${id}.png`}
                alt={`Carta ${id}`}
                />
            ))}
            </div>
            <div id="secretos">
            {mySecrets.map(id => (
                <img
                key={id}
                src={`src/assets/cartas/${id}.png`}
                alt={`Secreto ${id}`}
                className={`carta_secreto${id === '03' || id === '04' ? ' asesino_complice' : ''}`}
                />
            ))}
            </div>
        </div>
    )
}

export default PanelJugador;