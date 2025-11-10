import React from 'react';
import type { Card } from '../interfaz_partida/InterfazPartida'; // Importa el tipo
import './ElegirCartasDeadCardFolly.css'; // Necesitarás crear este CSS

// Props que el modal necesita
interface Props {
  isOpen: boolean;
  cartas: Card[]; // Serán 'myCards'
  onCartaSeleccionada: (carta: Card) => void;
}

function ElegirCartasDeadCardFolly({ isOpen, cartas, onCartaSeleccionada }: Props) {
  
  // Si no debe estar abierto, no renderiza nada
  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-dcf-overlay">
      <div className="modal-dcf-content">
        <h2>Dead Card Folly</h2>
        <p>Todos los jugadores deben elegir una carta para intercambiar.</p>
        <p>Selecciona una carta de tu mano:</p>
        
        <div className="modal-dcf-cartas">
          {cartas.map((carta) => (
            <img
              key={carta.card_id}
              className="modal-dcf-carta-img"
              src={`/cartas/${carta.description}.png`}
              alt={`Carta ${carta.description}`}
              onClick={() => onCartaSeleccionada(carta)}
            />
          ))}
        </div>
        
        {/* No hay botón de "Cerrar", la selección es obligatoria */}
      </div>
    </div>
  );
}

export default ElegirCartasDeadCardFolly;