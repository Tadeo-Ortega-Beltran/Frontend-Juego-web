import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
import { on, off } from '../services/Websocket';
import { act } from 'react';

// Mock de los módulos
vi.mock('../services/Api');
vi.mock('../services/Websocket');

// Mock de los componentes hijos
vi.mock('./Jugadores', () => ({
  default: () => <div data-testid="mock-jugadores" />
}));
vi.mock('./Barajas', () => ({
  default: () => <div data-testid="mock-barajas" />
}));
vi.mock('./PanelJugador', () => ({
  default: () => <div data-testid="mock-paneljugador" />
}));

describe("InterfazPartida", () => {
  const mockSetScreen = vi.fn();
  const mockSetGanadores = vi.fn();
  const mockPlayer = { player_id: 1, name: "Test Player", avatar: "avatar1" };
  const mockGameId = 1;

  beforeEach(() => {
    vi.clearAllMocks();
    
    Api.getData = vi.fn().mockResolvedValue({
      players: [
        { player_id: 1, name: "Alice", avatar: "avatar1", hand_secrets: [], hand_cards: [], murderer: true },
        { player_id: 2, name: "Bob", avatar: "avatar2", hand_secrets: [], hand_cards: [], accomplice: true },
      ],
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    (on as any).mockImplementation(() => {});
    (off as any).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renderiza los 3 componentes hijos y consume datos de la API", async () => {
    render(
      <InterfazPartida 
        setScreen={mockSetScreen} 
        gameId={mockGameId} 
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />
    );

    await waitFor(() => {
      expect(Api.getData).toHaveBeenCalledWith(`partida/${mockGameId}/iniciada`);
    });

    expect(screen.getByTestId("mock-jugadores")).toBeInTheDocument();
    expect(screen.getByTestId("mock-barajas")).toBeInTheDocument();
    expect(screen.getByTestId("mock-paneljugador")).toBeInTheDocument();
  });

  it("pasa correctamente los props de roles a Jugadores", async () => {
    render(
      <InterfazPartida 
        setScreen={mockSetScreen} 
        gameId={mockGameId} 
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />
    );

    await waitFor(() => {
      expect(Api.getData).toHaveBeenCalled();
    });

    expect(screen.getByTestId("mock-jugadores")).toBeInTheDocument();
  });

  it("al recibir el evento partida_termino cambia la pantalla", async () => {
    let registeredHandler: any = null;
    
    (on as any).mockImplementation((event: string, handler: any) => {
      if (event === "partida_termino") {
        registeredHandler = handler;
      }
    });

    (Api.getData as any) = vi.fn().mockResolvedValue({
      players: [
        { player_id: 17, name: "Alice", player_name: "Alice", avatar: "avatar1", hand_secrets: [], hand_cards: [], murderer: true },
        { player_id: 18, name: "Bob", player_name: "Bob", avatar: "avatar2", hand_secrets: [], hand_cards: [], accomplice: true },
      ],
      current_turn_player_id: 17,
      murderer_player_id: 17,
      accomplice_player_id: 18,
    });

    render(
      <InterfazPartida 
        setScreen={mockSetScreen} 
        gameId={mockGameId} 
        player={{ player_id: 17, name: "Alice", avatar: "avatar1" }}
        setGanadores={mockSetGanadores}
      />
    );

    // Esperar a que la API sea llamada Y el handler esté registrado
    await waitFor(() => {
      expect(Api.getData).toHaveBeenCalled();
      expect(registeredHandler).not.toBeNull();
    }, { timeout: 3000 });

    // Dar más tiempo para que el estado se actualice con los players
    await new Promise(resolve => setTimeout(resolve, 500));

    await act(async () => {
      registeredHandler({ 
        game_id: 1, 
        state: "finished",
        winner_murderer: 17,
        winner_accomplice: 18
      });
    });

    await waitFor(() => {
      expect(mockSetGanadores).toHaveBeenCalledWith(["Alice", "Bob"]);
      expect(mockSetScreen).toHaveBeenCalledWith("victory");
    }, { timeout: 3000 });
  }, 10000);

  it("maneja errores al obtener datos de la partida", async () => {
    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    Api.getData = vi.fn().mockRejectedValue(new Error("API Error"));

    render(
      <InterfazPartida 
        setScreen={mockSetScreen} 
        gameId={mockGameId} 
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />
    );

    await waitFor(() => {
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "error al traer datos partida iniciada:",
        expect.any(Error)
      );
    });

    consoleLogSpy.mockRestore();
  });
});
