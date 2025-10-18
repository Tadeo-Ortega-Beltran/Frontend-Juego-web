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
  // Ahora player debe tener player_id como number, no solo name
  const mockPlayer = { player_id: 1, player_name: "Alice" };

  // Mock de la API adaptado a la estructura real esperada por InterfazPartida
  const mockApiPlayersRaw = [
    {
      player_id: 1,
      name: "Alice",
      avatar: "brent",
      hand_secrets: [
        { secret_id: 3, description: "3", revelado: false },
        { secret_id: 9, description: "9", revelado: false }
      ],
      hand_cards: [
        { card_id: 101, description: "101" }
      ],
      murderer: true,
      accomplice: false,
      is_host: true,
    },
    {
      player_id: 2,
      name: "Bob",
      avatar: "quin",
      hand_secrets: [
        { secret_id: 4, description: "4", revelado: false },
      ],
      hand_cards: [
        { card_id: 202, description: "202" }
      ],
      murderer: false,
      accomplice: true,
      is_host: false,
    }
  ];

  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
    mockApiGetData.mockReset();
    mockSetScreen.mockReset();
  });

  it("renderiza los 3 componentes hijos y consume datos de la API", async () => {
    mockApiGetData.mockResolvedValue({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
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
    mockApiGetData.mockResolvedValue({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    const Jugadores = (await import("./Jugadores")).default as any;

    render(<InterfazPartida setScreen={mockSetScreen} gameId={999} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("mock-jugadores")).toBeInTheDocument();
    });

    // La última llamada a Jugadores debe tener los roles correctos (ahora por ID numérico)
    expect(Jugadores).toHaveBeenLastCalledWith(
      expect.objectContaining({
        asesino: 1,
        complice: 2,
        myPlayerID: 1,
        primerTurno: 1,
        players: expect.any(Array), // Puede ser igual a la adaptación, o puedes matchear más específico
      }),
      undefined
    );
  });

  it("al recibir el evento partida_termino cambia la pantalla", async () => {
    mockApiGetData.mockResolvedValue({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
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
