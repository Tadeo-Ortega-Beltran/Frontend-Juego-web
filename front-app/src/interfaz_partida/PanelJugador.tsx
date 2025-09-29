import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import type { Card, Secret } from './InterfazPartida';
import './PanelJugador.css';


function PanelJugador({
  myPlayerID,
  miTurno,
  setMiTurno,
  myCards,
  setMyCards,
  mySecrets,
  setMySecrets,
}: {
  myPlayerID: string;
  miTurno: boolean;
  setMiTurno: React.Dispatch<React.SetStateAction<boolean>>;
  myCards: Card[];
  setMyCards: React.Dispatch<React.SetStateAction<Card[]>>;
  mySecrets: Secret[];
  setMySecrets: React.Dispatch<React.SetStateAction<Secret[]>>;
}){

    const [descarteCompleto, setDescarteCompleto] = useState(false);
    
    const tieneAsesinoComplice = mySecrets.some(
    secret => secret.secret_id === 3 || secret.secret_id === 4
    );

    // ESCUCHA A EVENTOS DEL WEBSOCKET
    useEffect(() => {
    // Handler para el evento jugador_repone
    const handleJugadorRepone = (payload: any) => {
        if (payload.player_id === myPlayerID) {
        setMyCards(payload.deck_r);
        }
    };

    // Handler para el evento jugador_descarto
    const handleJugadorDescarto = (payload: any) => {
        if (payload.player_id === myPlayerID) {
        setDescarteCompleto(true);
        }
    };

    // Handler para el evento cambio_de_turno
    const handleCambioDeTurno = (payload: any) => {
        if (payload.player_id === myPlayerID) {
        setMiTurno(true);
        }
    };

    on("jugador_repone", handleJugadorRepone);
    on("jugador_descarto", handleJugadorDescarto);
    on("cambio_de_turno", handleCambioDeTurno);

    return () => {
        off("jugador_repone", handleJugadorRepone);
        off("jugador_descarto", handleJugadorDescarto);
        off("cambio_de_turno", handleCambioDeTurno);
    };
    }, [myPlayerID, setMyCards, setDescarteCompleto]);
        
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