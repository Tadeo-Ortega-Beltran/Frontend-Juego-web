import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, test, expect, vi } from 'vitest';
import ModalSeleccionCartas from './ModalSeleccionCartas';
import type { Card } from '../InterfazPartida';
import { on, off } from '../../services/Websocket';

// Mantenemos el mock con 5 cartas para simular el caso real del juego.
const mockCartas: Card[] = [
  { card_id: 101, description: '1' },
  { card_id: 102, description: '2' },
  { card_id: 103, description: '3' },
  { card_id: 104, description: '4' },
  { card_id: 105, description: '5' },
];

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

vi.mock('../../services/Websocket', () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

describe('ModalSeleccionCartas', () => {

  const mockMyCards = [];
  const mockMostrarModalAshes = true;
  const mockSetMostrarModalAshes = vi.fn()

  test('debería renderizar el título y las 5 imágenes de las cartas', () => {
    render(
      <ModalSeleccionCartas
        cartas={mockCartas}
        onCartaSeleccionada={() => {}}
        onCerrar={() => {}}
        myCards={mockMyCards}
        mostrarModalAshes= {mockMostrarModalAshes}
        setMostrarModalAshes={mockSetMostrarModalAshes}
        myPlayerId={1}
        gameId={1}
        eventCardId={1}
        actorId={1}
      />
    );

    // El título no ha cambiado, así que esta prueba sigue igual.
    expect(screen.getByText('Selecciona una carta')).toBeInTheDocument();

    // Verificamos que se rendericen 5 imágenes.
    const imagenesDeCartas = screen.getAllByRole('img');
    expect(imagenesDeCartas).toHaveLength(5);

    // MODIFICADO: Ya no buscamos texto. Verificamos que una de las imágenes
    // tenga el texto alternativo correcto.
    expect(screen.getByAltText('Carta 3')).toBeInTheDocument();
  });

  test('debería llamar a onCartaSeleccionada con la carta correcta al hacer clic en su imagen', () => {
    const handleCartaSeleccionadaMock = vi.fn();

    render(
      <ModalSeleccionCartas
        cartas={mockCartas}
        onCartaSeleccionada={handleCartaSeleccionadaMock}
        onCerrar={() => {}}
        myCards={mockMyCards}
        mostrarModalAshes= {mockMostrarModalAshes}
        setMostrarModalAshes={mockSetMostrarModalAshes}
        myPlayerId={1}
        gameId={1}
        eventCardId={1}
        actorId={1}
      />
    );

    // MODIFICADO: Ya no buscamos el elemento por su texto.
    // Ahora buscamos la IMAGEN por su texto alternativo.
    const imagenDeLaCuartaCarta = screen.getByAltText('Carta 4');
    
    // Simulamos un clic directamente en la imagen.
    fireEvent.click(imagenDeLaCuartaCarta);

    // Las verificaciones sobre la función mock no cambian.
    expect(handleCartaSeleccionadaMock).toHaveBeenCalledTimes(1);
    expect(handleCartaSeleccionadaMock).toHaveBeenCalledWith(mockCartas[3]); // 'soga' es el 4to elemento (índice 3)
  });

  test('si mostrarModalAshes es false soy espectador', () => {
    render(
      <ModalSeleccionCartas
        cartas={mockCartas}
        onCartaSeleccionada={() => {}}
        onCerrar={() => {}}
        myCards={mockMyCards}
        mostrarModalAshes= {false}
        setMostrarModalAshes={mockSetMostrarModalAshes}
        myPlayerId={1}
        gameId={1}
        eventCardId={1}
        actorId={1}
      />
    );

    expect(screen.queryByText('Selecciona una carta')).not.toBeInTheDocument();
    expect(screen.getByText('Se jugo Look Into The Ashes')).toBeInTheDocument();
  });

  test('se cierra el modal al escuchar jugador_descarta', () => {
    const setMostrarModalAshesMock = vi.fn();

    // Guardamos la función callback que el componente registre con `on`
    let callbackRegistrada: (() => void) | undefined;

    (on as vi.Mock).mockImplementation((evento, callback) => {
      if (evento === "jugador_descarta") {
        callbackRegistrada = callback;
      }
    });

    render(
      <ModalSeleccionCartas
        cartas={mockCartas}
        onCartaSeleccionada={() => {}}
        onCerrar={() => {}}
        myCards={[]}
        mostrarModalAshes={true}
        setMostrarModalAshes={setMostrarModalAshesMock}
        myPlayerId={1}
        gameId={1}
        eventCardId={1}
        actorId={1}
      />
    );

    // Simulamos que se recibe el evento jugador_descarta
    expect(callbackRegistrada).toBeDefined();
    callbackRegistrada!();

    // Verificamos que se haya llamado a setMostrarModalAshes con null
    expect(setMostrarModalAshesMock).toHaveBeenCalledTimes(1);
    expect(setMostrarModalAshesMock).toHaveBeenCalledWith(null);

    // Verificamos que se haya registrado y removido el listener correctamente
    expect(on).toHaveBeenCalledWith("jugador_descarta", expect.any(Function));
    expect(off).toHaveBeenCalledWith("jugador_descarta", expect.any(Function));
  });

});