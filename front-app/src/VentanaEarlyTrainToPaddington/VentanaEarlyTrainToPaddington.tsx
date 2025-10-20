import React from 'react';
import './VentanaEarlyTrainToPaddington.css'; 

function VentanaEarlyTrainToPaddington({ isOpen, mensaje, onCerrar }) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="overlay-notificacion">
      <div className="modal-notificacion">
        <p>{mensaje}</p>
        <button onClick={onCerrar}>Cerrar</button>
      </div>
    </div>
  );
}

export default VentanaEarlyTrainToPaddington;