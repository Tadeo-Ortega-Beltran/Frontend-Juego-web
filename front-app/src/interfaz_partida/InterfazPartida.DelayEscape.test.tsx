import { render, screen, act } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
import { on } from '../services/Websocket';

vi.mock('../services/Api');
vi.mock('../services/Websocket');
vi.mock('./Jugadores', () => ({ default: () => <div data-testid="jugadores-mock"></div> }));
vi.mock('./Barajas', () => ({ default: () => <div data-testid="barajas-mock"></div> }));
vi.mock('./PanelJugador', () => ({ default: () => <div data-testid="panel-jugador-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarJugador', () => ({ default: () => <div data-testid="seleccionar-jugador-mock"></div> }));
vi.mock('../seleccionar/SeleccionarJugadorEvento', () => ({ default: () => <div data-testid="seleccionar-jugador-evento-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSecreto', () => ({ default: () => <div data-testid="seleccionar-secreto-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSet', () => ({ default: () => <div data-testid="seleccionar-set-mock"></div> }));
vi.mock('./ModalSeleccionCartas/ModalSeleccionCartas', () => ({ default: () => <div data-testid="modal-ashes-mock"></div> }));

vi.mock('../VentanaDelayEscape/VentanaDelayEscape', () => ({ 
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
  const handlers = {};

  beforeEach(() => {
    vi.clearAllMocks();
    (Api.getData as any).mockResolvedValue({ 
      players: [mockPlayer], 
      current_turn_player_id: 1 
    });

    (on as any).mockImplementation((event, cb) => {
      handlers[event] = cb;
    });
  });

  test('debería abrir el modal "VentanaDelayEscape" al recibir el evento "evento_pendiente"', async () => {
    render(
      <InterfazPartida 
        setScreen={() => {}}
        gameId={1}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />
    );

    expect(screen.queryByText("Se Jugo Delay The Murderer Scape")).not.toBeInTheDocument();

    act(() => {
      handlers["evento_pendiente"]({ event_code: "23", game_id: 1 });
    });

    expect(await screen.findByText("Se Jugo Delay The Murderer Scape")).toBeInTheDocument();
  });
});
