import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import NotSoFast from './NotSoFast';
import Api from '../services/Api';

vi.mock('../services/Api', () => ({
  default: {
    putData: vi.fn(),
  },
}));

describe('NotSoFast', () => {
  const mockGameId = 55;
  const mockPlayerId = 101;
  const mockActorId = 999;
  const mockEventCardId = 888;
  const mockSetId = 0;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('debería renderizar el botón deshabilitado si el jugador no tiene carta "16"', () => {
    render(
      <NotSoFast
        myCards={[{ description: "99" }]}
        gameId={mockGameId}
        myPlayerId={mockPlayerId}
        effect_type="event"
        event_card_id={mockEventCardId}
        actor_player_id={mockActorId}
        setId={mockSetId}
      />
    );

    const boton = screen.getByText(/Jugar Not So fast/i);
    expect(boton).toBeDisabled();
  });

  test('debería renderizar el botón habilitado si el jugador tiene carta "16"', () => {
    render(
      <NotSoFast
        myCards={[{ description: "16" }]}
        gameId={mockGameId}
        myPlayerId={mockPlayerId}
        effect_type="event"
        event_card_id={mockEventCardId}
        actor_player_id={mockActorId}
        setId={mockSetId}
      />
    );

    const boton = screen.getByText(/Jugar Not So fast/i);
    expect(boton).toBeEnabled();
  });

  test('debería llamar a Api.putData con los parámetros correctos al hacer clic', async () => {
    render(
      <NotSoFast
        myCards={[{ description: "16" }]}
        gameId={mockGameId}
        myPlayerId={mockPlayerId}
        effect_type="event"
        event_card_id={mockEventCardId}
        actor_player_id={mockActorId}
        setId={mockSetId}
      />
    );

    const boton = screen.getByText(/Jugar Not So fast/i);
    fireEvent.click(boton);

    await waitFor(() => {
      expect(Api.putData).toHaveBeenCalledWith('jugar_not_so_fast', {
        game_id: mockGameId,
        player_id: mockPlayerId,
        effect_type: 'event',
        actor_player_id: mockActorId,
        event_card_id: mockEventCardId,
        set_id: mockSetId,
      });
    });
  });

  test('no debería romper si Api.putData lanza un error', async () => {
    (Api.putData as any).mockImplementationOnce(() => {
      throw new Error('Falla de red');
    });

    render(
      <NotSoFast
        myCards={[{ description: "16" }]}
        gameId={mockGameId}
        myPlayerId={mockPlayerId}
        effect_type="event"
        event_card_id={mockEventCardId}
        actor_player_id={mockActorId}
        setId={mockSetId}
      />
    );

    const boton = screen.getByText(/Jugar Not So fast/i);
    fireEvent.click(boton);

    await waitFor(() => {
      expect(Api.putData).toHaveBeenCalledTimes(1);
    });
  });
});
