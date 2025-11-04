/** @vitest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { vi, describe, test, expect, beforeEach } from 'vitest';
import Lobby from './Lobby';
import Api from '../services/Api';
import { on, off } from '../services/Websocket';

// --- MOCK DE SERVICIOS ---

// 1. Mock de API
vi.mock('../services/Api', () => ({
  default: {
    getData: vi.fn(),
    putData: vi.fn(),
    deleteData: vi.fn(), // Crítico para tu funcionalidad
  },
}));

// 2. Mock de WebSocket (para capturar y simular eventos)
const wsHandlers: { [key: string]: (data: any) => void } = {};
vi.mock('../services/Websocket', () => ({
  on: (event: string, handler: (data: any) => void) => {
    wsHandlers[event] = handler;
  },
  off: (event: string) => {
    delete wsHandlers[event];
  },
}));

// 3. Mock de los avatares (import.meta.glob)
vi.stubGlobal('import', {
  meta: {
    glob: (pattern, options) => ({
      "../assets/avatar/0.jpg": { default: "avatar-mock-0.jpg" },
      "../assets/avatar/1.png": { default: "avatar-mock-1.png" },
    }),
  },
});

// 4. Mock de alert (porque el WS lo llama)
vi.spyOn(window, 'alert').mockImplementation(() => {});

// --- DATOS DE PRUEBA ---
const mockHost = { player_id: 1, name: 'Host' };
const mockGuest = { player_id: 2, name: 'Invitado' }; // El jugador que va a abandonar
const mockGameId = 123;
const mockWsId = "abc-123-xyz";
const mockSetScreen = vi.fn();

// Datos que devuelve la API
const mockLobbyData = {
  players: [mockHost, mockGuest],
  max_players: 6,
  min_players: 2,
  host_id: 1, // mockHost es el host
};


describe('Lobby - Funcionalidad de Abandonar Partida (Invitado)', () => {

  beforeEach(() => {
    // Reseteamos todos los mocks
    vi.clearAllMocks();
    
    // Simulamos la respuesta de Api.getData()
    (Api.getData as vi.Mock).mockResolvedValue(mockLobbyData);
    // Simulamos la respuesta de Api.deleteData()
    (Api.deleteData as vi.Mock).mockResolvedValue({ success: true });
  });

  test('El Host NO ve el botón "Abandonar Partida"', async () => {
    render(
      <Lobby 
        player={mockHost} // Renderizamos como el Host
        gameId={mockGameId}
        wsId={mockWsId}
        setScreen={mockSetScreen}
      />
    );

    // Esperamos a que cargue el botón del Host
    expect(await screen.findByText('Cancelar Partida')).toBeInTheDocument();
    
    // Verificamos que el botón del Invitado NO está
    expect(screen.queryByText('Abandonar Partida')).not.toBeInTheDocument();
  });

  test('El Invitado ve "Abandonar Partida" y al hacer clic llama a la API y cambia de pantalla', async () => {
    render(
      <Lobby 
        player={mockGuest} // Renderizamos como el Invitado
        gameId={mockGameId}
        wsId={mockWsId}
        setScreen={mockSetScreen}
      />
    );

    // Esperamos a que aparezca el botón "Abandonar Partida"
    const botonAbandonar = await screen.findByText('Abandonar Partida');
    expect(botonAbandonar).toBeInTheDocument();
    
    // Verificamos que el botón del Host NO está
    expect(screen.queryByText('Cancelar Partida')).not.toBeInTheDocument();
    
    // Hacemos clic en el botón
    fireEvent.click(botonAbandonar);

    // Verificamos que se llamó a la API correcta
    // Tu función 'abandonarPartida' no es async, por lo que no necesitamos 'await'
    expect(Api.deleteData).toHaveBeenCalledWith(
      `abandonar_partida/${mockGuest.player_id}/${mockWsId}`,
      {} // Tu función pasa un objeto vacío
    );
      
    // Verificamos que se redirige a la homepage
    expect(mockSetScreen).toHaveBeenCalledWith('homepage');
  });

  test('El lobby se actualiza (alerta y lista) cuando un jugador abandona (evento WS)', async () => {
    render(
      <Lobby 
        player={mockHost} // Renderizamos como Host (para que se quede)
        gameId={mockGameId}
        wsId={mockWsId}
        setScreen={mockSetScreen}
      />
    );

    // 1. Verificamos que el Invitado está en la lista
    expect(await screen.findByText('Invitado')).toBeInTheDocument();
    
    // 2. Simulamos el evento de WebSocket que el backend enviaría
    const eventoPayload = {
      exit_player_id: 2, // El ID del Invitado que abandona
      message: 'El jugador "Invitado" ha abandonado el lobby.'
    };
    
    act(() => {
      // Ejecutamos el handler que el componente Lobby registró
      wsHandlers['jugador_abandona_lobby'](eventoPayload);
    });

    // 3. Verificamos los resultados
    await waitFor(() => {
      // Verificamos que se mostró el alert
      expect(window.alert).toHaveBeenCalledWith(eventoPayload.message);
      
      // Verificamos que el jugador fue eliminado de la lista
      expect(screen.queryByText('Invitado')).not.toBeInTheDocument();
    });
  });

});