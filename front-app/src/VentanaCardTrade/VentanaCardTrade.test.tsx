import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import VentanaCardTrade from './VentanaCardTrade';

// Mock ModalSeleccionCartas
vi.mock('../interfaz_partida/ModalSeleccionCartas/ModalSeleccionCartas', () => ({
  default: ({ cartas, onCartaSeleccionada, onCerrar }) => (
    <div data-testid="modal-seleccion-cartas">
      <button data-testid="close-modal" onClick={onCerrar}>Cerrar Modal</button>
      {cartas.map((carta) => (
        <button key={carta.card_id} data-testid={`carta-${carta.card_id}`} onClick={() => onCartaSeleccionada(carta)}>
          {carta.description}
        </button>
      ))}
    </div>
  )
}));

// Mock Api
vi.mock('../services/Api', () => ({
  default: {
    putData: vi.fn().mockResolvedValue({})
  }
}));

// Mock Websocket on/off
let listeners = {};
vi.mock('../services/Websocket', () => ({
  on: (event, cb) => { listeners[event] = cb; },
  off: (event, cb) => { delete listeners[event]; }
}));

const mockPayload = {
  event_name: 'card_trade',
  game_id: 'game1',
  event_card_id: 'ev1',
  players_choices: [
    { player_id: '1', hand: [{ card_id: 'a', description: 'A' }, { card_id: 'b', description: 'B' }], to_player_id: '2' },
    { player_id: '2', hand: [{ card_id: 'c', description: 'C' }], to_player_id: '1' }
  ]
};

const mockSpectatorPayload = {
  event_name: 'card_trade',
  game_id: 'game1',
  event_card_id: 'ev1',
  players_choices: [
    { player_id: '1', hand: [{ card_id: 'a', description: 'A' }], to_player_id: '2' },
    { player_id: '2', hand: [{ card_id: 'c', description: 'C' }], to_player_id: '1' }
  ]
};

beforeEach(() => {
  listeners = {};
});

describe('VentanaCardTrade', () => {
  it('muestra el modal de selección de cartas para el participante', async () => {
    render(<VentanaCardTrade myPlayerID={'1'} />);
    // Simula evento elegir_cartas
    act(() => {
      listeners['elegir_cartas']({ datos: mockPayload });
    });
    expect(screen.getByTestId('modal-seleccion-cartas')).toBeInTheDocument();
    // Selecciona una carta
    await act(async () => {
      fireEvent.click(screen.getByTestId('carta-a'));
    });
    // Modal se cierra y muestra "El otro jugador está eligiendo su carta"
    expect(screen.getByText('El otro jugador está eligiendo su carta')).toBeInTheDocument();
  });

  it('muestra notificación de espectador si no participa', () => {
    render(<VentanaCardTrade myPlayerID={'3'} />);
    act(() => {
      listeners['elegir_cartas']({ datos: mockSpectatorPayload });
    });
    expect(screen.getByText(/dos jugadores están intercambiando cartas/)).toBeInTheDocument();
    // Cierra notificación
    fireEvent.click(screen.getByText('Cerrar'));
    expect(screen.queryByText(/dos jugadores están intercambiando cartas/)).not.toBeInTheDocument();
  });

  it('muestra cartel de espera tras seleccionar carta', async () => {
    render(<VentanaCardTrade myPlayerID={'1'} />);
    act(() => {
      listeners['elegir_cartas']({ datos: mockPayload });
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('carta-a'));
    });
    expect(screen.getByText('El otro jugador está eligiendo su carta')).toBeInTheDocument();
    // Cierra cartel
    fireEvent.click(screen.getByText('Cerrar'));
    expect(screen.queryByText('El otro jugador está eligiendo su carta')).not.toBeInTheDocument();
  });

  it('no muestra nada si no hay evento', () => {
    render(<VentanaCardTrade myPlayerID={'1'} />);
    expect(screen.queryByTestId('modal-seleccion-cartas')).not.toBeInTheDocument();
    expect(screen.queryByText('El otro jugador está eligiendo su carta')).not.toBeInTheDocument();
  });
});
