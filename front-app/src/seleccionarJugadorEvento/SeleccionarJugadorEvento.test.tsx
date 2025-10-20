import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import SeleccionarJugadorEvento from './SeleccionarJugadorEvento';
import Api from '../services/Api';
import { on, off } from '../services/Websocket';
import { type Player } from '../interfaz_partida/InterfazPartida';

vi.mock('../services/Api');
vi.mock('../services/Websocket');

describe('SeleccionarJugadorEvento', () => {
  const myPlayerID = 101;
  const mockGameId = 42;
  const mockPlayers: Player[] = [
    {
      player_id: 101,
      player_name: 'Jugador Propio',
      player_avatar: '/avatar1.png',
      player_secrets: [],
      player_cards: [],
    },
    {
      player_id: 102,
      player_name: 'Oponente 1',
      player_avatar: '/avatar2.png',
      player_secrets: [],
      player_cards: [],
    },
    {
      player_id: 103,
      player_name: 'Oponente 2',
      player_avatar: '/avatar3.png',
      player_secrets: [],
      player_cards: [],
    },
  ];

  let eventHandlers: { [key: string]: Function } = {};

  beforeEach(() => {
    vi.clearAllMocks();
    eventHandlers = {};
    
    (on as any).mockImplementation((event: string, handler: Function) => {
      eventHandlers[event] = handler;
    });
    
    (off as any).mockImplementation(() => {});
    (Api.putData as any).mockResolvedValue({});
  });

  const simularEvento = (data: any) => {
    if (eventHandlers['elegir_jugador_evento']) {
      eventHandlers['elegir_jugador_evento'](data);
    }
  };

  test('NO debería renderizar el modal inicialmente', () => {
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

  test('debería incluir al jugador propio cuando el evento es "and_then_there_was_one_more_choose_player"', async () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );
    
    simularEvento({ 
      actor_player_id: myPlayerID,
      event_name: 'and_then_there_was_one_more_choose_player',
      secret_id: 123,
      event_card_id: 456
    });
    
    expect(await screen.findByText('Seleccionar Jugador')).toBeInTheDocument();
    expect(screen.getByText('Jugador Propio')).toBeInTheDocument();
    expect(screen.getByText('Oponente 1')).toBeInTheDocument();
    expect(screen.getByText('Oponente 2')).toBeInTheDocument();
  });

  test('debería setear correctamente secret_id y event_card_id cuando vienen en el evento', async () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );
    
    const mockSecretId = 789;
    const mockEventCardId = 321;
    
    simularEvento({ 
      actor_player_id: myPlayerID,
      secret_id: mockSecretId,
      event_card_id: mockEventCardId
    });
    
    await screen.findByText('Seleccionar Jugador');
    
    const botonElegirOponente1 = screen.getByText('Oponente 1').closest('.jugadorCard')?.querySelector('.btnElegir');
    fireEvent.click(botonElegirOponente1!);
    
    await waitFor(() => {
      expect(Api.putData).toHaveBeenCalledWith('elegir_jugador_evento', {
        player_id: myPlayerID,
        game_id: mockGameId,
        target_player_id: 102,
        event_card_id: mockEventCardId,
        secret_id: mockSecretId,
      });
    });
  });

  test('debería setear ownIncluded a true solo para "and_then_there_was_one_more_choose_player"', async () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );
    
    // Primero simular evento regular
    simularEvento({ 
      actor_player_id: myPlayerID,
      secret_id: 123,
      event_card_id: 456
    });
    
    await screen.findByText('Seleccionar Jugador');
    expect(screen.queryByText('Jugador Propio')).not.toBeInTheDocument();
    
    // Cerrar el modal
    const botonElegir = screen.getByText('Oponente 1').closest('.jugadorCard')?.querySelector('.btnElegir');
    fireEvent.click(botonElegir!);
    
    await waitFor(() => {
      expect(screen.queryByText('Seleccionar Jugador')).not.toBeInTheDocument();
    });
    
    // Ahora simular evento "and_then_there_was_one_more_choose_player"
    simularEvento({ 
      actor_player_id: myPlayerID,
      event_name: 'and_then_there_was_one_more_choose_player',
      secret_id: 123,
      event_card_id: 456
    });
    
    await screen.findByText('Seleccionar Jugador');
    expect(screen.getByText('Jugador Propio')).toBeInTheDocument();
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
        event_card_id: null,
        secret_id: null,
      });
    });
    expect(screen.queryByText('Seleccionar Jugador')).not.toBeInTheDocument();
  });

  test('debería poder elegir al jugador propio en evento "and_then_there_was_one_more_choose_player"', async () => {
    render(
      <SeleccionarJugadorEvento 
        myPlayerID={myPlayerID}
        players={mockPlayers}
        gameId={mockGameId}
      />
    );
    
    simularEvento({ 
      actor_player_id: myPlayerID,
      event_name: 'and_then_there_was_one_more_choose_player',
      secret_id: 999,
      event_card_id: 888
    });
    
    await screen.findByText('Seleccionar Jugador');
    
    const botonElegirPropio = screen.getByText('Jugador Propio').closest('.jugadorCard')?.querySelector('.btnElegir');
    expect(botonElegirPropio).toBeInTheDocument();
    fireEvent.click(botonElegirPropio!);
    
    await waitFor(() => {
      expect(Api.putData).toHaveBeenCalledWith('elegir_jugador_evento', {
        player_id: myPlayerID,
        game_id: mockGameId,
        target_player_id: myPlayerID,
        event_card_id: 888,
        secret_id: 999,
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
