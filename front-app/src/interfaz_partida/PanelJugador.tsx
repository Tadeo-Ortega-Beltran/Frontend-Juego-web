import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Card, Secret } from './InterfazPartida';
import './PanelJugador.css';



function PanelJugador({ miTurno, myCards, mySecrets}: {
  miTurno: boolean;
  myCards: Card[];
  mySecrets: Secret[];
}) {

    const [descarteCompleto, setDescarteCompleto] = useState(false);
    
    const tieneAsesinoComplice = mySecrets.some(
    secret => secret.secret_id === 3 || secret.secret_id === 4
    );

    // aca iria la escucha del WS para ver las siguientes cosas
        // si es mi turno
        // si ya descarté cartas
        
    return (
        <div id="panel">
        <div id="turno_holder">
        {miTurno && (
            <div id="controles">
            <div id="aviso_turno">
                <p>ES TU TURNO:</p>
            </div>
            {!descarteCompleto && <button>DESCARTAR</button>}
            {descarteCompleto && <button id="boton_terminar_turno">TERMINAR TURNO</button>}
            </div>
        )}
        </div>
        <div id="cartas_mano">
        {myCards.map(card => (
            <img
            key={card.card_id}
            className={`carta_mano${miTurno ? " carta_mano_mi_turno" : ""}`}
            src={`src/assets/cartas/${card.card_id}.png`}
            alt={`Carta ${card.card_id}`}
            />
        ))}
        </div>
        <div id="secretos">
        {mySecrets.map(secret => (
            <img
            key={secret.secret_id}
            src={`src/assets/cartas/${secret.secret_id}.png`}
            alt={`Secreto ${secret.secret_id}`}
            className={`carta_secreto${secret.secret_id === 3 || secret.secret_id === 4 ? " asesino_complice" : ""}`}
            />
        ))}
        </div>
    </div>
    )
}

export default PanelJugador;