import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import NSFNotification from './NSFNotification';
import { on, off } from '../services/Websocket';

vi.mock('../services/Websocket', () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

describe('NSFNotification', () => {
  const mockPlayers = [
    { player_id: 1, player_name: 'Jugador 1', player_avatar: '/avatar1.png' },
    { player_id: 2, player_name: 'Jugador 2', player_avatar: '/avatar2.png' },
  ];

  let callback: (data: any) => void;
  (on as any).mockImplementation((event, cb) => {
    if (event === "not_so_fast_jugada") callback = cb;
  });
  (off as any).mockImplementation(() => {});

  test('no debería renderizar nada inicialmente', () => {
    render(<NSFNotification players={mockPlayers} />);
    expect(screen.queryByText(/Not So Fast/i)).not.toBeInTheDocument();
  });

  test("debería mostrar la notificación cuando se recibe el evento 'not_so_fast_jugada'", async () => {
    render(<NSFNotification players={mockPlayers} />);

    // simulamos el evento dentro de act()
    await act(async () => {
      callback({ player_id: 1 });
    });

    // esperamos hasta que aparezca el texto en el DOM
    await waitFor(() => {
      expect(screen.getByText(/Not So Fast/i)).toBeInTheDocument();
      expect(screen.getByText(/Jugador 1 cancelo la accion/i)).toBeInTheDocument();;
    });
  });

  test('debería desaparecer la notificación al hacer clic en "Cerrar"', async () => {
    render(<NSFNotification players={mockPlayers} />);

    await act(async () => {
      callback({ player_id: 2 });
    });

    await waitFor(() => {
      expect(screen.getByText(/Jugador 2 cancelo la accion/i)).toBeInTheDocument();
    });

    const botonCerrar = screen.getByRole("button", { name: /Cerrar/i });
    fireEvent.click(botonCerrar);

    await waitFor(() => {
      expect(screen.queryByText(/Not So Fast/i)).not.toBeInTheDocument();
    });
  });

  test('debería desregistrarse del evento al desmontarse', () => {
    const { unmount } = render(<NSFNotification players={mockPlayers} />);
    unmount();
    expect(off).toHaveBeenCalledWith('not_so_fast_jugada', expect.any(Function));
  });
});
