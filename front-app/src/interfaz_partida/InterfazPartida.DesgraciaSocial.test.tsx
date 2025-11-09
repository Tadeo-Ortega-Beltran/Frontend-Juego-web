/** @vitest-environment jsdom */
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { vi, describe, test, expect, beforeEach } from 'vitest';

const { MockPanelJugador } = vi.hoisted(() => {
  return {
    MockPanelJugador: vi.fn(() => <div data-testid="panel-jugador-mock"></div>),
  };
});


vi.mock('./PanelJugador', () => ({ default: MockPanelJugador }));
vi.mock('./Jugadores', () => ({ default: () => <div data-testid="jugadores-mock"></div> }));
vi.mock('./Barajas', () => ({ default: () => <div data-testid="barajas-mock"></div> }));
vi.mock('./ModalSeleccionCartas/ModalSeleccionCartas', () => ({ default: () => <div /> }));
vi.mock('../Seleccionar/SeleccionarJugador', () => ({ default: () => <div /> }));
vi.mock('../seleccionarJugadorEvento/SeleccionarJugadorEvento', () => ({ default: () => <div /> }));
vi.mock('../Seleccionar/SeleccionarSecreto', () => ({ default: () => <div /> }));
vi.mock('../Seleccionar/SeleccionarSet', () => ({ default: () => <div /> }));
vi.mock('../VentanaDelayEscape/VentanaDelayEscape', () => ({ default: () => <div /> }));
vi.mock('../VentanaEarlyTrainToPaddington/VentanaEarlyTrainToPaddington', () => ({ default: () => <div /> }));
vi.mock('../services/Api');
vi.mock('../services/Websocket', () => ({
  on: vi.fn(),
  off: vi.fn(),
}));


import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
import { on } from '../services/Websocket';

const mockPlayer = { player_id: 1 };
const mockSetGanadores = vi.fn();
const mockSetScreen = vi.fn();
const mockGameId = 1;

describe('InterfazPartida - Lógica de Desgracia Social', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    MockPanelJugador.mockClear(); 
    (Api.putData as vi.Mock).mockResolvedValue({ new_turn_player_id: 2 });
  });

  test('pasa enDesgracia={true} a PanelJugador si todos los secretos están revelados', async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        { 
          player_id: 1, 
          hand_secrets: [
            { secret_id: 10, revelado: true },
            { secret_id: 11, revelado: true }
          ],
          hand_cards: []
        }
      ],
      current_turn_player_id: 2,
      draft_cards: [], turnos: []
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={mockGameId} player={mockPlayer} setGanadores={mockSetGanadores} />);

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
      
      const lastCallProps = MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(true);
    });
  });

  test('pasa enDesgracia={false} si al menos un secreto no está revelado', async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        { 
          player_id: 1, 
          hand_secrets: [
            { secret_id: 10, revelado: true },
            { secret_id: 11, revelado: false }
          ],
          hand_cards: []
        }
      ],
      current_turn_player_id: 2,
      draft_cards: [], turnos: []
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={mockGameId} player={mockPlayer} setGanadores={mockSetGanadores} />);

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
      const lastCallProps = MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(false);
    });
  });

  test('pasa enDesgracia={false} si no hay secretos', async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        { player_id: 1, hand_secrets: [], hand_cards: [] }
      ],
      current_turn_player_id: 2,
      draft_cards: [], turnos: []
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={mockGameId} player={mockPlayer} setGanadores={mockSetGanadores} />);

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
      const lastCallProps = MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(false);
    });
  });

  test('NO saltea el turno automáticamente si miTurno=true y enDesgracia=true', async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        { 
          player_id: 1, 
          hand_secrets: [{ secret_id: 10, revelado: true }],
          hand_cards: [] 
        }
      ],
      current_turn_player_id: 1,
      draft_cards: [], turnos: []
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={mockGameId} player={mockPlayer} setGanadores={mockSetGanadores} />);

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    expect(Api.putData).not.toHaveBeenCalledWith(
      `robar/${mockGameId}/${mockPlayer.player_id}`,
      {}
    );
    expect(Api.putData).not.toHaveBeenCalledWith(
      `pasar_turno/${mockGameId}`, 
      {}
    );
  });
});