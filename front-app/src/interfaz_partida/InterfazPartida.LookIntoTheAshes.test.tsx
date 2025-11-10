import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
// 'on' ya no es necesario directamente; los handlers se capturan vía mock

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

vi.mock('../services/Api');
// Capturamos todos los handlers registrados por 'on'
const wsHandlers: Record<string, Function[]> = {};
vi.mock('../services/Websocket', () => ({
  on: (event: string, cb: Function) => {
    if (!wsHandlers[event]) wsHandlers[event] = [];
    wsHandlers[event].push(cb);
  },
  off: (event: string, cb: Function) => {
    if (wsHandlers[event]) {
      wsHandlers[event] = wsHandlers[event].filter(h => h !== cb);
    }
  }
}));
vi.mock('./Jugadores', () => ({ default: () => <div data-testid="jugadores-mock"></div> }));
vi.mock('./Barajas', () => ({ default: () => <div data-testid="barajas-mock"></div> }));

let capturedPanelJugadorProps: any;
vi.mock('./PanelJugador', () => ({ 
    default: (props: any) => {
        capturedPanelJugadorProps = props;
        return <div data-testid="panel-jugador-mock"></div>;
    } 
}));


vi.mock('../Seleccionar/SeleccionarJugador', () => ({ default: () => <div data-testid="seleccionar-jugador-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSecreto', () => ({ default: () => <div data-testid="seleccionar-secreto-mock"></div> }));
vi.mock('../Seleccionar/SeleccionarSet', () => ({ default: () => <div data-testid="seleccionar-set-mock"></div> }));

vi.mock('./ModalSeleccionCartas/ModalSeleccionCartas', () => ({ 
  default: ({ cartas, onCartaSeleccionada, mostrarModalAshes }) => (
    mostrarModalAshes ? (
      <div data-testid="modal-ashes-mock">
        <h1>Selecciona una carta</h1>
        {cartas.map(carta => (
          <img 
            key={carta.card_id}
            alt={`Carta ${carta.description}`}
            onClick={() => onCartaSeleccionada(carta)}
          />
        ))}
      </div>
    ) : null
  )
}));


// --- DATOS DE PRUEBA ---

const mockPlayer = { player_id: 1, name: 'Jugador 1' };
const mockLookIntoAshesCard = { card_id: 20, description: '20' }; 

const mockCartasDelBroadcast = [
  { card_id: 201, description: '1' },
  { card_id: 202, description: '2' },
  { card_id: 203, description: '3' },
  { card_id: 204, description: '4' },
  { card_id: 205, description: '5' },
];


const mockSetGanadores = vi.fn();

describe('InterfazPartida - Flujo de Look into the Ashes', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
    capturedPanelJugadorProps = undefined;
    (Api.putData as unknown as { mockResolvedValue: Function }).mockResolvedValue?.({ success: true });
    // En caso de que el casting anterior no exista, forzamos el mock así:
    (Api.putData as any) = vi.fn().mockResolvedValue({ success: true });
    (Api.getData as any) = vi.fn().mockResolvedValue({ players: [mockPlayer], deck_d: [] });
  });

  test('handleJugarCarta debería llamar a la API con el payload correcto', async () => {
    render(<InterfazPartida setScreen={() => {}} gameId={1} player={mockPlayer} setGanadores={mockSetGanadores} />);
    capturedPanelJugadorProps.onJugarCarta(mockLookIntoAshesCard);
    
    await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith('jugar_carta', {
            player_id: 1,
            game_id: 1,
            card_ids: [20], 
        });
    });
    expect(screen.queryByText('Selecciona una carta')).not.toBeInTheDocument();
  });

  test('debería abrir el modal al recibir el evento "elegir_cartas"', async () => {
    render(<InterfazPartida setScreen={() => {}} gameId={1} player={mockPlayer} setGanadores={mockSetGanadores} />);
    const onMock = on as vi.Mock;
    const elegirCartasHandler = onMock.mock.calls.find(call => call[0] === 'elegir_cartas')[1];
    

    elegirCartasHandler({ event_name: "look_into_ashes", player_id: 1, available_cards: mockCartasDelBroadcast });


    expect(await screen.findByText('Selecciona una carta')).toBeInTheDocument();

    expect(screen.getByAltText('Carta 4')).toBeInTheDocument();
  });
  
  test('handleCartaElegidaDeCenizas debería llamar a la API con el payload correcto', async () => {
    render(<InterfazPartida setScreen={() => {}} gameId={1} player={mockPlayer} setGanadores={mockSetGanadores} />);
    capturedPanelJugadorProps.onJugarCarta(mockLookIntoAshesCard);
    
    const onMock = on as vi.Mock;
    const elegirCartasHandler = onMock.mock.calls.find(call => call[0] === 'elegir_cartas')[1];
    
    elegirCartasHandler({event_name: "look_into_ashes", player_id: 1, available_cards: mockCartasDelBroadcast });

    const cartaParaElegir = await screen.findByAltText('Carta 3');
    fireEvent.click(cartaParaElegir);
    await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith('elegir_carta', {
            player_id: 1,
            game_id: 1,
            selected_card_id: 203,
            event_name: 'card_selection',
            event_card_id: 20,
            available_cards: mockCartasDelBroadcast,
        });
    });
    expect(screen.queryByRole('heading', { name: /Selecciona una carta/i })).not.toBeInTheDocument();
  });
});