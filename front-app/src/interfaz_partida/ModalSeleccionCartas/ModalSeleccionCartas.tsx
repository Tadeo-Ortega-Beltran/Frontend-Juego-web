import React, { useEffect } from 'react';
import type { Card, Player } from '../InterfazPartida';
import './ModalSeleccionCartas.css';
import NotSoFast from '../../NotSoFastComponent/NotSoFast';
import { off, on } from '../../services/Websocket';

interface ModalSeleccionCartasProps {
    onCartaSeleccionada: (carta: Card) => void;
    onCerrar: () => void;
    cartas: Card[];
    myCards: Card[];
    mostrarModalAshes: boolean | null;
    setMostrarModalAshes: React.Dispatch<React.SetStateAction<boolean | null>>
    myPlayerId: number,
    gameId: number,
    eventCardId: number,
    actorId: number
}

const ModalSeleccionCartas: React.FC<ModalSeleccionCartasProps> = ({ 
  cartas, onCartaSeleccionada, onCerrar, myCards, mostrarModalAshes, setMostrarModalAshes,
  myPlayerId, gameId, eventCardId, actorId
 }) => {

  useEffect(() => {
    const cerrar = () => {
      setMostrarModalAshes(null);
    }
    on("jugador_descarta", cerrar);
    return() => {
      off("jugador_descarta", cerrar);
    }
  },[]);

  if(mostrarModalAshes === null) return;

  if(!mostrarModalAshes){
    return(
      <div className="overlay">
            <div className="seleccionarCarta_espectador">
                <h2>Se jugo Look Into The Ashes</h2>
                <NotSoFast myCards={myCards} myPlayerId={myPlayerId} gameId={gameId} effect_type={"event"}
                           actor_player_id={actorId} event_card_id={eventCardId} setId={0} />
            </div>
        </div>
    );
  }

  return (
    <div className="modal-overlay">
        <div className="modal-content">
            <h2>Selecciona una carta</h2>
            <div className="cartas-container">
                {cartas.map((carta) => (
                    <div 
                        key={carta.card_id} 
                        className="carta-seleccionable" 
                        onClick={() => onCartaSeleccionada(carta)}
                        >
                        <img src={`/cartas/${carta.description}.png`} alt={`Carta ${carta.description}`} />
                    </div>
                ))}
            </div>
      </div>
    </div>
  );
};

export default ModalSeleccionCartas;