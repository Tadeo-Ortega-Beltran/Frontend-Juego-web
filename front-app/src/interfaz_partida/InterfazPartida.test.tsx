import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import InterfazPartida from "./InterfazPartida";
import type { Player, Secret, Card } from "./InterfazPartida";

// Mocks para los componentes hijos
vi.mock("./Jugadores", () => ({
  __esModule: true,
  default: vi.fn(() => <div data-testid="mock-jugadores" />),
}));
vi.mock("./Barajas", () => ({
  __esModule: true,
  default: vi.fn(() => <div data-testid="mock-barajas" />),
}));
vi.mock("./PanelJugador", () => ({
  __esModule: true,
  default: vi.fn(() => <div data-testid="mock-paneljugador" />),
}));

// Mock del sistema de eventos WebSocket
const handlers: Record<string, Function[]> = {};
vi.mock("../services/Websocket", () => ({
  on: (event: string, handler: Function) => {
    handlers[event] = handlers[event] || [];
    handlers[event].push(handler);
  },
  off: (event: string, handler: Function) => {
    if (handlers[event]) {
      handlers[event] = handlers[event].filter(h => h !== handler);
    }
  },
}));

// Mock de la API
const mockApiGetData = vi.fn();
vi.mock("../services/Api", () => ({
  __esModule: true,
  default: {
    getData: (...args: any[]) => mockApiGetData(...args),
  }
}));

describe("InterfazPartida", () => {
  const mockSetScreen = vi.fn();
  const mockPlayer = { name: "Alice" };

  const mockPlayers: Player[] = [
    {
      player_id: 1,
      player_name: "Alice",
      player_avatar: "brent",
      player_secrets: [
        { secret_id: 3, secret_type: 1, revelado: false },
        { secret_id: 9, secret_type: 2, revelado: false }
      ],
      player_cards: [
        { card_id: 101 }
      ],
    },
    {
      player_id: 2,
      player_name: "Bob",
      player_avatar: "quin",
      player_secrets: [
        { secret_id: 4, secret_type: 2, revelado: false },
      ],
      player_cards: [
        { card_id: 202 }
      ],
    }
  ];

  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
    mockApiGetData.mockReset();
    mockSetScreen.mockReset();
  });

  it("renderiza los 3 componentes hijos y consume datos de la API", async () => {
    mockApiGetData.mockResolvedValue({
      players: mockPlayers,
      turno: 1,
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={123} player={mockPlayer} />);

    // Esperar a que la API haya sido llamada y los hijos rendericen
    await waitFor(() => {
      expect(screen.getByTestId("mock-jugadores")).toBeInTheDocument();
      expect(screen.getByTestId("mock-barajas")).toBeInTheDocument();
      expect(screen.getByTestId("mock-paneljugador")).toBeInTheDocument();
    });

    // Verifica que la API se llamó correctamente
    expect(mockApiGetData).toHaveBeenCalledWith("partida/123/iniciada");
  });

  it("pasa correctamente los props de roles a Jugadores", async () => {
    // Alice es asesino (secret_id 3), Bob es complice (secret_id 4)
    mockApiGetData.mockResolvedValue({
      players: mockPlayers,
      turno: 1,
    });

    const Jugadores = (await import("./Jugadores")).default as any;

    render(<InterfazPartida setScreen={mockSetScreen} gameId={999} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("mock-jugadores")).toBeInTheDocument();
    });

    // La última llamada a Jugadores debe tener los roles correctos
    expect(Jugadores).toHaveBeenLastCalledWith(
    expect.objectContaining({
        asesino: "Alice",
        complice: "Bob",
        myPlayerID: "Alice",
        primerTurno: "Alice",
        players: mockPlayers,
    }),
    undefined
    );
  });

  it("al recibir el evento partida_termino cambia la pantalla", async () => {
    mockApiGetData.mockResolvedValue({
      players: mockPlayers,
      turno: 1,
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={456} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("mock-jugadores")).toBeInTheDocument();
    });

    // Simula el evento
    act(() => {
      handlers["partida_termino"].forEach(h => h({}));
    });

    expect(mockSetScreen).toHaveBeenCalledWith("victory");
  });
});