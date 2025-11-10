/** @vitest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, test, expect, beforeEach } from 'vitest';

// --- Componente a Testear ---
import ElegirCartasDeadCardFolly from './ElegirCartasDeadCardFolly';
// Importamos el tipo 'Card' desde la ubicación que usa el componente
import type { Card } from '../interfaz_partida/InterfazPartida';

// --- Datos de Prueba ---

// Mock de la función callback
const mockOnCartaSeleccionada = vi.fn();

// Mock de un array de cartas
const mockCartas: Card[] = [
  { card_id: 101, description: '15', card_type: 'event' },
  { card_id: 102, description: '18', card_type: 'set' },
  { card_id: 103, description: '22', card_type: 'event' },
];

describe('ElegirCartasDeadCardFolly', () => {

  // Limpiamos el mock de la función antes de cada test
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('no renderiza nada cuando isOpen es false', () => {
    const { container } = render(
      <ElegirCartasDeadCardFolly 
        isOpen={false} 
        cartas={mockCartas} 
        onCartaSeleccionada={mockOnCartaSeleccionada} 
      />
    );

    // Verificamos que el título no esté
    expect(screen.queryByText('Dead Card Folly')).not.toBeInTheDocument();
    // Verificamos que el componente devolvió null
    expect(container.firstChild).toBeNull();
  });

  test('renderiza el modal y todas las cartas cuando isOpen es true', () => {
    render(
      <ElegirCartasDeadCardFolly 
        isOpen={true} 
        cartas={mockCartas} 
        onCartaSeleccionada={mockOnCartaSeleccionada} 
      />
    );

    // Verificamos el texto estático
    expect(screen.getByText('Dead Card Folly')).toBeInTheDocument();
    expect(screen.getByText('Selecciona una carta de tu mano:')).toBeInTheDocument();

    // Verificamos que se renderizaron todas las cartas (como imágenes)
    const imagenesDeCartas = screen.getAllByRole('img');
    expect(imagenesDeCartas).toHaveLength(mockCartas.length); // Deben ser 3

    // Verificamos que los 'alt' y 'src' sean correctos
    const carta1 = screen.getByAltText('Carta 15') as HTMLImageElement;
    expect(carta1.src).toContain('/cartas/15.png');
    
    const carta2 = screen.getByAltText('Carta 18') as HTMLImageElement;
    expect(carta2.src).toContain('/cartas/18.png');
  });

  test('llama a onCartaSeleccionada con el objeto de la carta correcta al hacer clic', () => {
    render(
      <ElegirCartasDeadCardFolly 
        isOpen={true} 
        cartas={mockCartas} 
        onCartaSeleccionada={mockOnCartaSeleccionada} 
      />
    );

    // Buscamos la segunda carta (la del medio) por su 'alt' text
    const segundaCartaImg = screen.getByAltText('Carta 18');

    // Hacemos clic en ella
    fireEvent.click(segundaCartaImg);

    // Verificamos que la función callback fue llamada...
    expect(mockOnCartaSeleccionada).toHaveBeenCalledTimes(1);
    
    // ...y que fue llamada CON EL OBJETO de la segunda carta
    expect(mockOnCartaSeleccionada).toHaveBeenCalledWith(mockCartas[1]);
  });
});