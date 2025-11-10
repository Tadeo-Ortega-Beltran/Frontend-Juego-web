/** @vitest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { vi, describe, test, expect, beforeEach } from 'vitest';
import Lobby from './Lobby';
import Api from '../services/Api';
import { on, off } from '../services/Websocket';


vi.mock('../services/Api', () => ({
  default: {
    getData: vi.fn(),
    putData: vi.fn(),
    deleteData: vi.fn(),
  },
}));

const wsHandlers: { [key: string]: (data: any) => void } = {};
vi.mock('../services/Websocket', () => ({
  on: (event: string, handler: (data: any) => void) => {
    wsHandlers[event] = handler;
  },
  off: (event: string) => {
    delete wsHandlers[event];
  },
}));


vi.stubGlobal('import', {
  meta: {
    glob: (pattern, options) => ({
      "../assets/avatar/0.jpg": { default: "avatar-mock-0.jpg" },
      "../assets/avatar/1.png": { default: "avatar-mock-1.png" },
    }),
  },
});

vi.spyOn(window, 'alert').mockImplementation(() => {});

// --- DATOS DE PRUEBA ---
const mockHost = { player_id: 1, name: 'Host' };
const mockGuest = { player_id: 2, name: 'Invitado' }; // El jugador que va a abandonar
const mockGameId = 123;
const mockWsId = "abc-123-xyz";
const mockSetScreen = vi.fn();

const mockLobbyData = {
  players: [mockHost, mockGuest],
  max_players: 6,
  min_players: 2,
  host_id: 1,
};


describe('Lobby - Funcionalidad de Abandonar Partida (Invitado)', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    
    (Api.getData as vi.Mock).mockResolvedValue(mockLobbyData);
    (Api.deleteData as vi.Mock).mockResolvedValue({ success: true });
  });

  test('El Host NO ve el botón "Abandonar Partida"', async () => {
    render(
      <Lobby 
        player={mockHost}
        gameId={mockGameId}
        wsId={mockWsId}
        setScreen={mockSetScreen}
      />
    );

    expect(await screen.findByText('Cancelar Partida')).toBeInTheDocument();
    
    expect(screen.queryByText('Abandonar Partida')).not.toBeInTheDocument();
  });

  test('El Invitado ve "Abandonar Partida" y al hacer clic llama a la API y cambia de pantalla', async () => {
    render(
      <Lobby 
        player={mockGuest}
        gameId={mockGameId}
        wsId={mockWsId}
        setScreen={mockSetScreen}
      />
    );

    const botonAbandonar = await screen.findByText('Abandonar Partida');
    expect(botonAbandonar).toBeInTheDocument();
    
    expect(screen.queryByText('Cancelar Partida')).not.toBeInTheDocument();
    
    fireEvent.click(botonAbandonar);

    expect(Api.deleteData).toHaveBeenCalledWith(
      `abandonar_partida/${mockGuest.player_id}/${mockWsId}`,
      {}
    );
      

    expect(mockSetScreen).toHaveBeenCalledWith('homepage');
  });

  test('El lobby se actualiza (alerta y lista) cuando un jugador abandona (evento WS)', async () => {
    render(
      <Lobby 
        player={mockHost}
        gameId={mockGameId}
        wsId={mockWsId}
        setScreen={mockSetScreen}
      />
    );

    expect(await screen.findByText('Invitado')).toBeInTheDocument();
    
    const eventoPayload = {
      exit_player_id: 2,
      exit_player_name: 'Invitado',
      message: 'El jugador "Invitado" ha abandonado la partida.'
    };
    
    act(() => {
      wsHandlers['jugador_abandona_lobby'](eventoPayload);
    });

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(eventoPayload.exit_player_name + " ha abandonado la partida.");
      
      expect(screen.queryByText('Invitado')).not.toBeInTheDocument();
    });
  });

});