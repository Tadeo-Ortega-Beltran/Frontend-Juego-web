import React from 'react';
import type { Card } from '../interfaz_partida/InterfazPartida';
import './ModalVentanaCardTrade.css';

interface ModalSeleccionCartasProps {
    onCartaSeleccionada: (carta: Card) => void;
    onCerrar: () => void;
    cartas: Card[];
}

const ModalSeleccionCartasCT: React.FC<ModalSeleccionCartasProps> = ({ cartas, onCartaSeleccionada, onCerrar }) => {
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

export default ModalSeleccionCartasCT;