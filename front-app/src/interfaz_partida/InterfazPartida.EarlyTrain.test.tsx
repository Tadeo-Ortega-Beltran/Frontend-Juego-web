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
vi.mock('../Seleccionar/SeleccionarJugadorEvento', () => ({ default: () => <div data-testid="seleccionar-jugador-evento-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSecreto', () => ({ default: () => <div data-testid="seleccionar-secreto-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSet', () => ({ default: () => <div data-testid="seleccionar-set-mock"></div> }));
vi.mock('./ModalSeleccionCartas/ModalSeleccionCartas', () => ({ default: () => <div data-testid="modal-ashes-mock"></div> }));

vi.mock('../VentanaEarlyTrainToPaddington/VentanaEarlyTrainToPaddington', () => ({ 
  default: ({ isOpen, mensaje }: { isOpen: boolean; mensaje: string }) => {
    if (!isOpen) return null;
    return (
      <div data-testid="ventana-earlytrain-mock">
        <p>{mensaje}</p>
      </div>
    );
  } 
}));

const mockPlayer = { player_id: 1, name: 'Jugador 1' };
const mockSetGanadores = vi.fn();

describe('InterfazPartida - Flujo de Early Train', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (Api.getData as any).mockResolvedValue({
      players: [mockPlayer],
      current_turn_player_id: 1,
    });
  });

  test('debería abrir el modal "VentanaEarlyTrainToPaddington" al recibir el evento "evento_jugado"', async () => {
    render(
      <InterfazPartida
        setScreen={() => {}}
        gameId={1}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />
    );

    const onMock = on as any;
    const handler = onMock.mock.calls.find((call: any[]) => call[0] === 'evento_jugado')[1];
    expect(handler).toBeDefined();

    act(() => {
      handler({ datos: { event_name: 'early_train_to_paddington', game_id: 1 } });
    });

    expect(await screen.findByText('El escape del Asesino está cerca, las primeras 6 cartas del mazo regular han sido descartadas')).toBeInTheDocument();
  });
});
