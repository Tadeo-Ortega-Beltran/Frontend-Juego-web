import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import InterfazPartida from './InterfazPartida'; // Ajusta la ruta
import Api from '../services/Api';
import { on, off } from '../services/Websocket';

vi.mock('../services/Api');
vi.mock('../services/Websocket');
vi.mock('./Jugadores', () => ({ default: () => <div data-testid="jugadores-mock"></div> }));
vi.mock('./Barajas', () => ({ default: () => <div data-testid="barajas-mock"></div> }));
vi.mock('./PanelJugador', () => ({ default: () => <div data-testid="panel-jugador-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarJugador', () => ({ default: () => <div data-testid="seleccionar-jugador-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarJugadorEvento', () => ({ default: () => <div data-testid="seleccionar-jugador-evento-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSecreto', () => ({ default: () => <div data-testid="seleccionar-secreto-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSet', () => ({ default: () => <div data-testid="seleccionar-set-mock"></div> }));
vi.mock('./ModalSeleccionCartas/ModalSeleccionCartas', () => ({ default: () => <div data-testid="modal-ashes-mock"></div> }));

vi.mock('./VentanaDelayEscape/VentanaDelayEscape', () => ({ 
  default: ({ isOpen, mensaje }) => {
    if (!isOpen) return null;
    return (
      <div data-testid="ventana-delay-mock">
        <p>{mensaje}</p>
      </div>
    );
  } 
}));

const mockPlayer = { player_id: 1, name: 'Jugador 1' };
const mockSetGanadores = vi.fn();

describe('InterfazPartida - Flujo de Delay Escape', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    (Api.getData as vi.Mock).mockResolvedValue({ 
      players: [mockPlayer], 
      current_turn_player_id: 1 
    });
  });

  test('debería abrir el modal "VentanaDelayEscape" al recibir el evento "evento_jugado"', async () => {
    render(
      <InterfazPartida 
        setScreen={() => {}}
        gameId={1}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />
    );

    expect(screen.queryByText("se acaba de retrasar el escape del asesino")).not.toBeInTheDocument();

    const onMock = on as vi.Mock;
    const handler = onMock.mock.calls.find(call => call[0] === 'evento_jugado')[1];
    
    expect(handler).toBeDefined();

    act(() => {
      handler({});
    });

    expect(await screen.findByText("Se retrasa el escape del asesino")).toBeInTheDocument();
  });
});