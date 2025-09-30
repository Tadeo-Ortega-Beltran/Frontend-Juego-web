// GameList.test.tsx
import { render, screen, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import GameList from "./GameList";
import Api from "../services/Api";
import { on } from "../services/Websocket";

// Mock de Api y Websocket
vi.mock("../services/Api", () => ({
  default: {
    getData: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock("../services/Websocket", () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

describe("GameList component", () => {
  const mockSetScreen = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra partidas cuando la API devuelve datos", async () => {
    (Api.getData as any).mockResolvedValueOnce([
      { game_id: 1, name: "Partida 1", cant_players: 2, max_players: 4, min_players: 2 },
      { game_id: 2, name: "Partida 2", cant_players: 3, max_players: 5, min_players: 2 },
    ]);

    render(<GameList setScreen={mockSetScreen} />);

    // Esperamos a que cargue
    await waitFor(() => {
      expect(screen.getByText(/Partida 1 \| jugadores: 2\/4/i)).toBeInTheDocument();
      expect(screen.getByText(/Partida 2 \| jugadores: 3\/5/i)).toBeInTheDocument();
    });
  });

  it("muestra mensaje cuando no hay partidas", async () => {
    (Api.getData as any).mockResolvedValueOnce([]);

    render(<GameList setScreen={mockSetScreen} />);

    await waitFor(() => {
      expect(screen.getByText("No hay partidas disponibles")).toBeInTheDocument();
    });
  });

  it("se suscribe al websocket y agrega una nueva partida", async () => {
    (Api.getData as any).mockResolvedValueOnce([]);

    render(<GameList setScreen={mockSetScreen} />);

    // Recuperar handler registrado con on()
    const handler = (on as any).mock.calls[0][1];

    // Simular mensaje entrante del websocket dentro de act
    act(() => {
        handler({
        game_id: 99,
        name: "Nueva partida",
        cant_players: 1,
        max_players: 2,
        min_players: 2,
        });
    });

    // esperar a que se renderice
    await waitFor(() => {
        expect(screen.getByText(/Partida 99 \| jugadores: 1\/2/i)).toBeInTheDocument();
    });
  });
});
