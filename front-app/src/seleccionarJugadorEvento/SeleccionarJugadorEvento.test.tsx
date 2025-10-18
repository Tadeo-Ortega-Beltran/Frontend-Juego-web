import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import SeleccionarJugadorEvento from './SeleccionarJugadorEvento';
import Api from '../services/Api';
import { on, off } from '../services/Websocket';
import { type Player } from '../interfaz_partida/InterfazPartida';

vi.mock('../services/Api');
vi.mock('../services/Websocket');

const myPlayerID = 101;
const mockGameId = 1;

const mockPlayers: Player[] = [
  { player_id: 101, player_name: 'Jugador Propio', player_avatar: 'avatar1.png', player_secrets: [], player_cards: [] },
  { player_id: 102, player_name: 'Oponente 1', player_avatar: 'avatar2.png', player_secrets: [], player_cards: [] },
  { player_id: 103, player_name: 'Oponente 2', player_avatar: 'avatar3.png', player_secrets: [], player_cards: [] },
];

const simularEvento = (payload: any) => {
  const onMock = on as vi.Mock;
  const handler = onMock.mock.calls.find(call => call[0] === 'elegir_jugador_evento')[1];
  if (handler) {
    act(() => {
      handler(payload);
    });
  }
};

describe('SeleccionarJugadorEvento', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    (Api.putData as vi.Mock).mockResolvedValue({ success: true });
  });

  test('no debería renderizarse por defecto', () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );
    expect(screen.queryByText('Seleccionar Jugador')).not.toBeInTheDocument();
  });

  test('debería abrir el modal al recibir el evento "elegir_jugador_evento" para el jugador correcto', async () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );

    simularEvento({ actor_player_id: myPlayerID });

    expect(await screen.findByText('Seleccionar Jugador')).toBeInTheDocument();
    expect(screen.getByText('Oponente 1')).toBeInTheDocument();
    expect(screen.getByText('Oponente 2')).toBeInTheDocument();
    expect(screen.queryByText('Jugador Propio')).not.toBeInTheDocument();
  });

  test('NO debería abrir el modal si el evento es para otro jugador', () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );

    simularEvento({ actor_player_id: 999 });

    expect(screen.queryByText('Seleccionar Jugador')).not.toBeInTheDocument();
  });

  test('debería llamar a la API y cerrar el modal al elegir un jugador', async () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );

    simularEvento({ actor_player_id: myPlayerID });
    await screen.findByText('Seleccionar Jugador');

    const botonElegirOponente1 = screen.getByText('Oponente 1').closest('.jugadorCard')?.querySelector('.btnElegir');
    expect(botonElegirOponente1).toBeInTheDocument();
    fireEvent.click(botonElegirOponente1!);

    await waitFor(() => {
      expect(Api.putData).toHaveBeenCalledWith('elegir_jugador_evento', {
        player_id: myPlayerID,
        game_id: mockGameId,
        target_player_id: 102,
      });
    });

    expect(screen.queryByText('Seleccionar Jugador')).not.toBeInTheDocument();
  });

  test('debería desregistrarse del evento de WebSocket al desmontarse', () => {
    const { unmount } = render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );

    unmount();

    expect(off).toHaveBeenCalledWith('elegir_jugador_evento', expect.any(Function));
  });

});