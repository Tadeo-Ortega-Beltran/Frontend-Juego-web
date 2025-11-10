import React from 'react';
import './VentanaEsperaDCF.css';

interface Props {
  isOpen: boolean;
}

function VentanaEsperaDCF({ isOpen }: Props) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-espera-dcf-overlay">
      <div className="modal-espera-dcf-content">
        <h2>Dead Card Folly</h2>
        <p>Tu carta ha sido seleccionada.</p>
        <p><strong>Esperando a que los demás jugadores elijan...</strong></p>
        {/* Aquí podrías agregar un spinner de CSS si quisieras */}
      </div>
    </div>
  );
}

export default VentanaEsperaDCF;