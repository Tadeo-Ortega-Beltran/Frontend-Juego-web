import React from 'react';
import './VentanaEsperaDCF.css';

interface Props {
  isOpen: boolean;
  onClose?: () => void;
}

function VentanaEsperaDCF({ isOpen, onClose }: Props) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-espera-dcf-overlay"
      role="dialog"
      aria-modal="true"
      onClick={() => onClose?.()} // cerrar al clickear fuera del modal (opcional)
    >
      <div className="modal-espera-dcf-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="dcf-close-button"
          aria-label="Cerrar"
          onClick={() => onClose?.()}
        >
          ×
        </button>

        <h2>Dead Card Folly</h2>
        <p>Tu carta ha sido seleccionada.</p>
        <p><strong>Esperando a que los demás jugadores elijan...</strong></p>
        {/* Aquí podrías agregar un spinner de CSS si quisieras */}
      </div>
    </div>
  );
}

export default VentanaEsperaDCF;