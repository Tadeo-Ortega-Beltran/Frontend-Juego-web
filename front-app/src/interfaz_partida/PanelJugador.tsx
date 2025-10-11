import { useState, useEffect } from 'react';
import { on, off } from '../services/Websocket';
import type { Card, Secret } from './InterfazPartida';
import './PanelJugador.css';
import Api from '../services/Api';
import JugarSet from '../JugarSet/JugarSet';

function PanelJugador({
  gameId,
  myPlayerID,
  miTurno,
  setMiTurno,
  setPrimerTurno,
  myCards,
  setMyCards,
  mySecrets,
  setMySecrets,
  onEndTurn,
}: {
  gameId: number;
  myPlayerID: number;
  miTurno: boolean;
  setMiTurno: React.Dispatch<React.SetStateAction<boolean>>;
  setPrimerTurno: React.Dispatch<React.SetStateAction<number>>;
  myCards: Card[];
  setMyCards: React.Dispatch<React.SetStateAction<Card[]>>;
  mySecrets: Secret[];
  setMySecrets: React.Dispatch<React.SetStateAction<Secret[]>>;
  onEndTurn: () => void;
}){

    const [descarteCompleto, setDescarteCompleto] = useState(false);
    const [selectedCards, setSelectedCards] = useState<number[]>([]);
    const [selectedDescription, setSelectedDescription] = useState<String[]>([]);
    
    const tieneAsesinoComplice = mySecrets.some(
    secret => secret.secret_id === 3 || secret.secret_id === 4
    );

    // ESCUCHA A EVENTOS DEL WEBSOCKET
    useEffect(() => {
    // Handler para el evento jugador_repone
    // Handler para el evento jugador_descarto
    const handleJugadorDescarto = (payload: any) => {
        if (payload.player_id === myPlayerID) {
        setDescarteCompleto(true);
        }
    };

    // Handler para el evento cambio_de_turno
    const handleCambioDeTurno = (payload: any) => {
        if (payload.new_turn_player_id === myPlayerID) {
        setMiTurno(true);
        setPrimerTurno(myPlayerID);
        setDescarteCompleto(false);
        } else {
        setMiTurno(false);
        setPrimerTurno(payload.new_turn_player_id);
        setDescarteCompleto(false);
      }
    };

    console.log(selectedDescription)

    on("jugador_repone", handleJugadorRepone);
    on("jugador_descarto", handleJugadorDescarto);
    on("cambio_de_turno", handleCambioDeTurno);

    return () => {
        off("jugador_descarto", handleJugadorDescarto);
        off("cambio_de_turno", handleCambioDeTurno);
    };
    }, [myPlayerID, setMyCards, setDescarteCompleto, selectedCards]);

    // --- SELECCIONAR CARTA ---
    const toggleCardSelection = (cardID: number, cardDescription: string) => {
        if (!miTurno) return; // no puede seleccionar fuera de turno
        // guardar ids seleccionados para descartar
        setSelectedCards(prev =>
        prev.includes(cardID)
            ? prev.filter(id => id !== cardID)
            : [...prev, cardID]
        );
        // guardar descripciones de cartas seleccionadas para chequear set valido
        setSelectedDescription(prev =>
        prev.includes(cardDescription)
            ? prev.filter(description => description !== cardDescription)
            : [...prev, cardDescription]
        );
    };

        // --- DESCARTAR ---
    const handleDescartar = async () => {
         if (selectedCards.length === 0) return;

        try {
        // Enviar info al back
        await Api.putData(`descartar`, {player_id: myPlayerID, game_id: gameId, card_ids: selectedCards});

        // Elimina las cartas descartadas de la mano local
        setMyCards(prev => prev.filter(c => !selectedCards.includes(c.card_id)));

        // Limpia selección y cambia estado
        setSelectedCards([]);
        setDescarteCompleto(true);

        } catch (error) {
            console.error("Error al descartar:", error);
        }
    };
        
    return (
        <div id="panel">
        <div id="turno_holder">
        {miTurno && (
            <div id="controles">
            <div id="aviso_turno">
                <p>ES TU TURNO:</p>
            </div>
                {!descarteCompleto && (<button onClick={handleDescartar} disabled={selectedCards.length === 0}>
                                        DESCARTAR
                                    </button>)}
                {descarteCompleto && (
                    <button id="boton_terminar_turno" onClick={onEndTurn}>
                    TERMINAR TURNO
                    </button>)}
                {<JugarSet selectedDescription={selectedDescription}/>}
            </div>
        )}
        </div>
        <div id="cartas_mano">
        {myCards.map(card => (
            <img
            key={card.card_id}
            className={`carta_mano${miTurno ? " carta_mano_mi_turno" : ""} ${
                        selectedCards.includes(card.card_id) ? " carta_seleccionada" : ""
            }`}
            src={`/cartas/${card.description}.png`}
            alt={`Carta ${card.description}`}
            onClick={() => toggleCardSelection(card.card_id, card.description)} // seleccionar carta al hacer click
            />
        ))}
        </div>
        <div id="secretos">
        {mySecrets.map(secret => (
            <img
            key={secret.secret_id}
            src={`/cartas/${secret.description}.png`}
            alt={`Secreto ${secret.description}`}
            className={`carta_secreto${[3, 4].includes(Number(secret.description)) ? " asesino_complice" : ""}`}
            />
        ))}
        </div>
    </div>
    )
}

export default PanelJugador;
