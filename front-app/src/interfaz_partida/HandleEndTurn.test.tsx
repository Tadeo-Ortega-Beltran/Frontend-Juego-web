import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import InterfazPartida from "./InterfazPartida";

// Mocks para los componentes hijos
vi.mock("./Jugadores", () => ({
  __esModule: true,
  default: vi.fn(() => <div data-testid="mock-jugadores" />),
}));
vi.mock("./Barajas", () => ({
  __esModule: true,
  default: vi.fn(() => <div data-testid="mock-barajas" />),
}));

// Mock de PanelJugador que expone el botón de terminar turno
vi.mock("./PanelJugador", () => ({
  __esModule: true,
  default: vi.fn(({ onEndTurn, miTurno }) => (
    <div data-testid="mock-paneljugador">
      {miTurno && (
        <button data-testid="btn-terminar-turno" onClick={onEndTurn}>
          TERMINAR TURNO
        </button>
      )}
    </div>
  )),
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

describe("InterfazPartida - handleEndTurn", () => {
  const mockSetScreen = vi.fn();
  const mockPlayer = { player_id: 1, player_name: "Alice" };

  const mockApiPlayersRaw = [
    {
      player_id: 1,
      name: "Alice",
      avatar: "brent",
      hand_secrets: [
        { secret_id: 3, description: "3", revelado: false },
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
      hand_secrets: [],
      hand_cards: [],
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

  it("llama a las APIs correctas al terminar turno", async () => {
    // Setup inicial
    mockApiGetData.mockResolvedValueOnce({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    // Mock para robar cartas
    mockApiGetData.mockResolvedValueOnce({
      player_id: 1,
      stolen_cards: [
        { card_id: 301, card_type: "defensa", description: "Aterrador", discarded: false },
        { card_id: 302, card_type: "accion", description: "Whisky", discarded: false }
      ]
    });

    // Mock para pasar turno
    mockApiGetData.mockResolvedValueOnce({
      player_id: 2
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={123} player={mockPlayer} />);

    // Esperar renderizado inicial
    await waitFor(() => {
      expect(screen.getByTestId("mock-paneljugador")).toBeInTheDocument();
    });

    const btnTerminarTurno = screen.getByTestId("btn-terminar-turno");
    expect(btnTerminarTurno).toBeInTheDocument();

    // Click en terminar turno
    await userEvent.click(btnTerminarTurno);

    // Verificar que se llamaron las APIs (inicial + robar + pasar_turno = 3 llamadas)
    await waitFor(() => {
      expect(mockApiGetData).toHaveBeenCalledTimes(3);
      // Verificar las llamadas específicas
      const calls = mockApiGetData.mock.calls;
      expect(calls[0][0]).toBe("partida/123/iniciada"); // Llamada inicial
      expect(calls[1][0]).toBe("robar/123/1"); // Robar cartas
      expect(calls[2][0]).toBe("pasar_turno/123"); // Pasar turno
    }, { timeout: 3000 });
  });

  it("actualiza las cartas del jugador al robar", async () => {
    const PanelJugador = (await import("./PanelJugador")).default as any;

    // Setup inicial
    mockApiGetData.mockResolvedValueOnce({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    // Mock para robar cartas - dos cartas nuevas
    mockApiGetData.mockResolvedValueOnce({
      player_id: 1,
      stolen_cards: [
        { card_id: 401, card_type: "defensa", description: "Nada de barbacoas", discarded: false },
        { card_id: 402, card_type: "accion", description: "Hacha", discarded: false }
      ]
    });

    // Mock para pasar turno
    mockApiGetData.mockResolvedValueOnce({
      player_id: 2
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={456} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-terminar-turno")).toBeInTheDocument();
    });

    // Capturar el número de llamadas inicial
    const initialCalls = PanelJugador.mock.calls.length;

    // Click en terminar turno
    await userEvent.click(screen.getByTestId("btn-terminar-turno"));

    // Verificar que PanelJugador recibió las cartas actualizadas
    await waitFor(() => {
      // Debe haber al menos una llamada más después del click
      expect(PanelJugador.mock.calls.length).toBeGreaterThan(initialCalls);
      
      const lastCall = PanelJugador.mock.calls[PanelJugador.mock.calls.length - 1][0];
      expect(lastCall.myCards).toHaveLength(3); // 1 inicial + 2 robadas
      expect(lastCall.myCards).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ card_id: 101 }),
          expect.objectContaining({ card_id: 401 }),
          expect.objectContaining({ card_id: 402 })
        ])
      );
    }, { timeout: 3000 });
  });

  it("actualiza primerTurno al pasar el turno", async () => {
    const Jugadores = (await import("./Jugadores")).default as any;

    // Setup inicial
    mockApiGetData.mockResolvedValueOnce({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    // Mock para robar cartas
    mockApiGetData.mockResolvedValueOnce({
      player_id: 1,
      stolen_cards: []
    });

    // Mock para pasar turno - ahora es turno del jugador 2
    mockApiGetData.mockResolvedValueOnce({
      player_id: 2
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={789} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-terminar-turno")).toBeInTheDocument();
    });

    // Verificar estado inicial
    let initialCall = Jugadores.mock.calls[Jugadores.mock.calls.length - 1][0];
    expect(initialCall.primerTurno).toBe(1);

    // Capturar el número de llamadas inicial
    const initialCalls = Jugadores.mock.calls.length;

    // Click en terminar turno
    await userEvent.click(screen.getByTestId("btn-terminar-turno"));

    // Verificar que Jugadores recibió el nuevo turno
    await waitFor(() => {
      // Debe haber al menos una llamada más después del click
      expect(Jugadores.mock.calls.length).toBeGreaterThan(initialCalls);
      
      const lastCall = Jugadores.mock.calls[Jugadores.mock.calls.length - 1][0];
      expect(lastCall.primerTurno).toBe(2);
    }, { timeout: 3000 });
  });

  it("no actualiza cartas si la respuesta es de otro jugador", async () => {
    const PanelJugador = (await import("./PanelJugador")).default as any;

    // Setup inicial
    mockApiGetData.mockResolvedValueOnce({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    // Mock para robar cartas - pero con player_id diferente
    mockApiGetData.mockResolvedValueOnce({
      player_id: 2, // Diferente al jugador actual
      stolen_cards: [
        { card_id: 501, card_type: "defensa", description: "Aqui no hay nadie", discarded: false }
      ]
    });

    // Mock para pasar turno
    mockApiGetData.mockResolvedValueOnce({
      player_id: 2
    });

    render(<InterfazPartida setScreen={mockSetScreen} gameId={999} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-terminar-turno")).toBeInTheDocument();
    });

    // Click en terminar turno
    await userEvent.click(screen.getByTestId("btn-terminar-turno"));

    // Esperar a que se procesen las llamadas
    await waitFor(() => {
      expect(mockApiGetData).toHaveBeenCalledTimes(3);
    });

    // Verificar que las cartas NO se actualizaron (sigue teniendo 1 carta)
    const lastCall = PanelJugador.mock.calls[PanelJugador.mock.calls.length - 1][0];
    expect(lastCall.myCards).toHaveLength(1);
    expect(lastCall.myCards[0].card_id).toBe(101);
  });

  it("maneja errores de la API gracefully", async () => {
    const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    // Setup inicial
    mockApiGetData.mockResolvedValueOnce({
      players: mockApiPlayersRaw,
      current_turn_player_id: 1,
      murderer_player_id: 1,
      accomplice_player_id: 2,
    });

    // Mock para robar cartas - falla
    mockApiGetData.mockRejectedValueOnce(new Error("Network error"));

    render(<InterfazPartida setScreen={mockSetScreen} gameId={111} player={mockPlayer} />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-terminar-turno")).toBeInTheDocument();
    });

    // Click en terminar turno
    await userEvent.click(screen.getByTestId("btn-terminar-turno"));

    // Verificar que se logueó el error
    await waitFor(() => {
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "Error al intentar terminal el turno:",
        expect.any(Error)
      );
    }, { timeout: 3000 });

    consoleLogSpy.mockRestore();
  });
});
