import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
import { on } from '../services/Websocket';

// --- SIMULACIÓN (MOCKING) ---

vi.mock('../services/Api');
vi.mock('../services/Websocket');
vi.mock('./Jugadores', () => ({ default: () => <div data-testid="jugadores-mock"></div> }));
vi.mock('./Barajas', () => ({ default: () => <div data-testid="barajas-mock"></div> }));

let capturedPanelJugadorProps: any;
vi.mock('./PanelJugador', () => ({ 
    default: (props: any) => {
        capturedPanelJugadorProps = props;
        return <div data-testid="panel-jugador-mock"></div>;
    } 
}));

// --- DATOS DE PRUEBA ---

const mockPlayer = { player_id: 1, name: 'Jugador 1' };
const mockLookIntoAshesCard = { card_id: 20, description: '20' }; 

// MODIFICADO: Las descriptions del broadcast simulado ahora son números.
const mockCartasDelBroadcast = [
  { card_id: 201, description: '1' },
  { card_id: 202, description: '2' },
  { card_id: 203, description: '3' },
  { card_id: 204, description: '4' },
  { card_id: 205, description: '5' },
];

describe('InterfazPartida - Flujo de Look into the Ashes', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
    capturedPanelJugadorProps = undefined;
    (Api.putData as vi.Mock) = vi.fn().mockResolvedValue({ success: true });
    (Api.getData as vi.Mock).mockResolvedValue({ players: [mockPlayer], deck_d: [] });
  });

  test('handleJugarCarta debería llamar a la API con el payload correcto', async () => {
    render(<InterfazPartida setScreen={() => {}} gameId={1} player={mockPlayer} />);
    capturedPanelJugadorProps.onJugarCarta(mockLookIntoAshesCard);
    
    await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith('jugar_carta', {
            player_id: 1,
            game_id: 1,
            card_ids: [[20]], 
        });
    });
    expect(screen.queryByText('Selecciona una carta')).not.toBeInTheDocument();
  });

  test('debería abrir el modal al recibir el evento "elegir_cartas"', async () => {
    render(<InterfazPartida setScreen={() => {}} gameId={1} player={mockPlayer} />);
    const onMock = on as vi.Mock;
    const elegirCartasHandler = onMock.mock.calls.find(call => call[0] === 'elegir_cartas')[1];
    
    elegirCartasHandler({ available_cards: mockCartasDelBroadcast });

    expect(await screen.findByText('Selecciona una carta')).toBeInTheDocument();
    // MODIFICADO: Verificamos que una de las cartas esté ahí por su nuevo 'alt' text.
    expect(screen.getByAltText('Carta 4')).toBeInTheDocument();
  });
  
  test('handleCartaElegidaDeCenizas debería llamar a la API con el payload correcto', async () => {
    render(<InterfazPartida setScreen={() => {}} gameId={1} player={mockPlayer} />);

    capturedPanelJugadorProps.onJugarCarta(mockLookIntoAshesCard);
    
    const onMock = on as vi.Mock;
    const elegirCartasHandler = onMock.mock.calls.find(call => call[0] === 'elegir_cartas')[1];
    elegirCartasHandler({ available_cards: mockCartasDelBroadcast });

    // MODIFICADO: Hacemos clic en la imagen con el nuevo 'alt' text.
    const cartaParaElegir = await screen.findByAltText('Carta 3');
    fireEvent.click(cartaParaElegir);

    await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith('elegir_carta', {
            player_id: 1,
            game_id: 1,
            selected_card_id: 203, // El ID de la carta con description '3'
            event_name: 'card_selection',
            event_card_id: 20,
            available_cards: [mockCartasDelBroadcast],
        });
    });
    
    expect(screen.queryByText('Selecciona una carta')).not.toBeInTheDocument();
  });
});