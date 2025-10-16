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
  const mockSetGameId = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra partidas cuando la API devuelve datos", async () => {
    (Api.getData as any).mockResolvedValueOnce([
      { game_id: 1, name: "Partida 1", cant_players: 2, max_players: 4, min_players: 2 },
      { game_id: 2, name: "Partida 2", cant_players: 3, max_players: 5, min_players: 2 },
    ]);

    render(<GameList setScreen={mockSetScreen} setGameId={mockSetGameId} />);

    // Esperamos a que cargue
    await waitFor(() => {
      expect(screen.getByText(/Partida 1 \| jugadores: 2\/4/i)).toBeInTheDocument();
      expect(screen.getByText(/Partida 2 \| jugadores: 3\/5/i)).toBeInTheDocument();
    });
  });

  it("muestra mensaje cuando no hay partidas", async () => {
    (Api.getData as any).mockResolvedValueOnce([]);

    render(<GameList setScreen={mockSetScreen} setGameId={mockSetGameId} />);

    await waitFor(() => {
      expect(screen.getByText("No hay partidas disponibles")).toBeInTheDocument();
    });
  });

  it("se suscribe al websocket y agrega una nueva partida", async () => {
    (Api.getData as any).mockResolvedValueOnce([]);

    render(<GameList setScreen={mockSetScreen} setGameId={mockSetGameId} />);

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
  
  it("permite unirse a una partida", async () => {
    const mockSetGameId = vi.fn();

    // Simulamos que la API devuelve partidas
    (Api.getData as any).mockResolvedValueOnce([
      { game_id: 5, name: "Partida 5", cant_players: 1, max_players: 4, min_players: 2 },
    ]);

    render(<GameList setScreen={mockSetScreen} setGameId={mockSetGameId} />);

    // Esperamos a que se renderice la partida
    await waitFor(() => {
      expect(screen.getByText(/Partida 5 \| jugadores: 1\/4/i)).toBeInTheDocument();
    });

    // Hacemos click en el botón
    const boton = screen.getByText(/Partida 5 \| jugadores: 1\/4/i);
    await act(async () => {
      boton.click();
    });

    // Verificamos que setGameId y setScreen fueron llamados
    expect(mockSetGameId).toHaveBeenCalledWith(5);
    expect(mockSetScreen).toHaveBeenCalledWith("form_unirse_partida");
  });

  it("actualiza la cantidad de jugadores cuando alguien se une a la partida", async () => {
    const mockSetGameId = vi.fn();

    // La API devuelve una partida inicial
    (Api.getData as any).mockResolvedValueOnce([
      { game_id: 10, name: "Partida 10", cant_players: 1, max_players: 4, min_players: 2 },
    ]);

    render(<GameList setScreen={mockSetScreen} setGameId={mockSetGameId} />);

    // Esperamos que se renderice la partida
    await waitFor(() => {
      expect(screen.getByText(/Partida 10 \| jugadores: 1\/4/i)).toBeInTheDocument();
    });

    // Recuperar handler registrado para "jugador_entro_lista"
    const handler = (on as any).mock.calls.find((call: any) => call[0] === "jugador_entro_lista")[1];

    // Simular que un jugador se une
    act(() => {
      handler({ game_id: 10, player_count: 2 });
    });

    // Esperamos que la cantidad de jugadores se actualice
    await waitFor(() => {
      expect(screen.getByText(/Partida 10 \| jugadores: 2\/4/i)).toBeInTheDocument();
    });
  });
  
  it("remueve una partida cuando se inicia", async () => {
    // Simulamos que la API devuelve la partida inicial
    (Api.getData as any).mockResolvedValueOnce([
      { game_id: 20, name: "Partida 20", cant_players: 2, max_players: 4, min_players: 2 },
    ]);

    render(<GameList setScreen={mockSetScreen} setGameId={mockSetGameId} />);

    // Esperamos a que se renderice la partida
    await waitFor(() => {
      expect(screen.getByText(/Partida 20 \| jugadores: 2\/4/i)).toBeInTheDocument();
    });

    // Recuperamos el handler del websocket "partida_iniciada"
    const handler = (on as any).mock.calls.find(([event]) => event === "partida_empieza")[1];

    // Disparamos el evento simulando que la partida empezó
    act(() => {
      handler({ game_id: 20 });
    });

    // Verificamos que la partida desaparezca (o cambie su estado)
    await waitFor(() => {
      expect(screen.queryByText(/Partida 20 \| jugadores: 2\/4/i)).not.toBeInTheDocument();
    });
  });
});
