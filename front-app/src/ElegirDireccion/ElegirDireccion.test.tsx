/** @vitest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, test, expect, beforeEach } from 'vitest';

// --- Dependencias Mockeadas ---

// Mock de la API
const { MockApi } = vi.hoisted(() => {
  return {
    MockApi: {
      putData: vi.fn(),
    },
  };
});
vi.mock('../services/Api', () => ({ default: MockApi }));

// Mock del Websocket (con capacidad de disparar eventos)
let listeners: { [key: string]: (payload: any) => void } = {};

vi.mock('../services/Websocket', () => ({
  on: (eventName: string, callback: (payload: any) => void) => {
    listeners[eventName] = callback;
  },
  off: (eventName: string) => {
    delete listeners[eventName];
  },
}));

// --- Componente a Testear ---
import ElegirDireccion from './ElegirDireccion';
import type { Player } from '../interfaz_partida/InterfazPartida';

// --- Datos de Prueba ---
const myPlayerID = 1;
const otherPlayerID = 2;

const mockPlayers: Player[] = [
  { player_id: 1, player_name: 'Yo Mismo', player_avatar: 'avatar1.png', player_secrets: [], player_cards: [] },
  { player_id: 2, player_name: 'Jugador 2', player_avatar: 'avatar2.png', player_secrets: [], player_cards: [] },
];

// Helper para disparar eventos de WS
const simulateWsEvent = (eventName: string, payload: any) => {
  if (listeners[eventName]) {
    listeners[eventName](payload);
  }
};

describe('ElegirDireccion', () => {

  beforeEach(() => {
    // Limpiamos los mocks y listeners antes de cada test
    vi.clearAllMocks();
    listeners = {};
    MockApi.putData.mockResolvedValue({}); // Que la API no falle por defecto
  });

  test('no renderiza nada por defecto', () => {
    const { container } = render(
      <ElegirDireccion myPlayerID={myPlayerID} players={mockPlayers} />
    );
    // El componente debe devolver 'null'
    expect(container.firstChild).toBeNull();
  });

  test('debería mostrar el modal de ACTOR si "myPlayerID" coincide con "actor_player_id"', async () => {
    render(
      <ElegirDireccion myPlayerID={myPlayerID} players={mockPlayers} />
    );

    // Disparamos el evento WS que inicia el modal
    simulateWsEvent('elegir_direccion_evento', {
      game_id: 10,
      event_card_id: 19,
      actor_player_id: myPlayerID // ¡Soy yo!
    });

    // Esperamos a que el estado se actualice y el modal aparezca
    await waitFor(() => {
      expect(screen.getByText('Elige en qué dirección quieres intercambiar una carta:')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'Izquierda' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Derecha' })).toBeInTheDocument();
  });

  test('debería mostrar el modal de ESPECTADOR si "myPlayerID" NO coincide', async () => {
    render(
      <ElegirDireccion myPlayerID={myPlayerID} players={mockPlayers} />
    );

    // Disparamos el evento WS, pero el actor es otro jugador
    simulateWsEvent('elegir_direccion_evento', {
      game_id: 10,
      event_card_id: 19,
      actor_player_id: otherPlayerID // ¡Es el Jugador 2!
    });

    await waitFor(() => {
      // Debería mostrar el nombre del Jugador 2
      expect(screen.getByText('Jugador 2 está eligiendo una dirección')).toBeInTheDocument();
    });

    // No debería mostrar los botones de selección
    expect(screen.queryByRole('button', { name: 'Izquierda' })).not.toBeInTheDocument();
  });

  test('debería llamar a Api.putData y cerrarse cuando el ACTOR hace clic en "Derecha"', async () => {
    render(
      <ElegirDireccion myPlayerID={myPlayerID} players={mockPlayers} />
    );

    // 1. Abrimos el modal del actor
    const eventPayload = {
      game_id: 10,
      event_card_id: 19,
      actor_player_id: myPlayerID
    };
    simulateWsEvent('elegir_direccion_evento', eventPayload);

    // 2. Esperamos que aparezca el botón y hacemos clic
    const botonDerecha = await screen.findByRole('button', { name: 'Derecha' });
    fireEvent.click(botonDerecha);

    // 3. Verificamos la llamada a la API
    await waitFor(() => {
      expect(MockApi.putData).toHaveBeenCalledWith(
        'elegir_direccion_evento',
        {
          game_id: 10,
          player_id: myPlayerID,
          event_card_id: 19,
          direction: 'right'
        }
      );
    });

    // 4. Verificamos que el modal se cerró (el botón ya no está)
    expect(screen.queryByRole('button', { name: 'Derecha' })).not.toBeInTheDocument();
  });
  
  test('debería cerrarse (tanto actor como espectador) cuando llega el evento "elegir_cartas"', async () => {
    render(
      <ElegirDireccion myPlayerID={myPlayerID} players={mockPlayers} />
    );

    // 1. Abrimos el modal de espectador
    simulateWsEvent('elegir_direccion_evento', {
      actor_player_id: otherPlayerID
    });
    
    const textoEspectador = await screen.findByText('Jugador 2 está eligiendo una dirección');
    expect(textoEspectador).toBeInTheDocument();

    // 2. Disparamos el evento de limpieza 'elegir_cartas'
    simulateWsEvent('elegir_cartas', {});

    // 3. Verificamos que el modal de espectador desapareció
    await waitFor(() => {
      expect(screen.queryByText('Jugador 2 está eligiendo una dirección')).not.toBeInTheDocument();
    });
  });
});