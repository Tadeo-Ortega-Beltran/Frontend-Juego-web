/** @vitest-environment jsdom */
import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import { vi, describe, test, expect, beforeEach } from "vitest";

// Mock de PanelJugador y WebSocket handlers usando vi.hoisted
const { MockPanelJugador, websocketHandlers } = vi.hoisted(() => {
  return {
    MockPanelJugador: vi.fn(() => <div data-testid="panel-jugador-mock"></div>),
    websocketHandlers: {} as Record<string, Function[]>,
  };
});

// Mock de Websocket con handlers expuestos
vi.mock("../services/Websocket", () => {
  const handlers = websocketHandlers;
  const connectWebSocket = vi.fn();
  const on = (event: string, handler: Function) => {
    handlers[event] = handlers[event] || [];
    handlers[event].push(handler);
  };
  const off = vi.fn((event: string, handler: Function) => {
    if (handlers[event]) {
      handlers[event] = handlers[event].filter((h) => h !== handler);
    }
  });
  return { connectWebSocket, on, off };
});

// Mocks de componentes
vi.mock("./PanelJugador", () => ({ default: MockPanelJugador }));
vi.mock("./Jugadores", () => ({
  default: () => <div data-testid="jugadores-mock"></div>,
}));
vi.mock("./Barajas", () => ({
  default: () => <div data-testid="barajas-mock"></div>,
}));
vi.mock("./ModalSeleccionCartas/ModalSeleccionCartas", () => ({
  default: () => <div />,
}));
vi.mock("../Seleccionar/SeleccionarJugador", () => ({
  default: () => <div />,
}));
vi.mock("../seleccionarJugadorEvento/SeleccionarJugadorEvento", () => ({
  default: () => <div />,
}));
vi.mock("../Seleccionar/SeleccionarSecreto", () => ({
  default: () => <div />,
}));
vi.mock("../Seleccionar/SeleccionarSet", () => ({ default: () => <div /> }));
vi.mock("../VentanaAñadirDetective/SeleccionarSetAñadirDet", () => ({
  default: () => <div />,
}));
vi.mock("../VentanaDelayEscape/VentanaDelayEscape", () => ({
  default: () => <div />,
}));
vi.mock(
  "../VentanaEarlyTrainToPaddington/VentanaEarlyTrainToPaddington",
  () => ({ default: () => <div /> }),
);
vi.mock("../NotSoFastComponent/NSFNotification", () => ({
  default: () => <div />,
}));
vi.mock("../ElegirDireccion/ElegirDireccion", () => ({
  default: () => <div />,
}));
vi.mock("../ElegirCartasDeadCardFolly/ElegirCartasDeadCardFolly", () => ({
  default: () => <div />,
}));
vi.mock("../VentanaEsperaDCF/VentanaEsperaDCF", () => ({
  default: () => <div />,
}));
vi.mock("../VotacionPYS/VotacionPYS", () => ({ default: () => <div /> }));
vi.mock("../services/Api");

import InterfazPartida from "./InterfazPartida";
import Api from "../services/Api";

const mockPlayer = { player_id: 1 };
const mockSetGanadores = vi.fn();
const mockSetScreen = vi.fn();
const mockGameId = 1;

describe("InterfazPartida - Lógica de Desgracia Social", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    MockPanelJugador.mockClear();
    // Limpiar handlers de WebSocket
    Object.keys(websocketHandlers).forEach(
      (key) => delete websocketHandlers[key],
    );

    (Api.putData as vi.Mock).mockResolvedValue({ new_turn_player_id: 2 });
  });

  test("pasa enDesgracia={false} por defecto (sin evento WebSocket)", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [
            { secret_id: 10, revelado: true },
            { secret_id: 11, revelado: true },
          ],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Aunque todos los secretos estén revelados, enDesgracia debe ser false
    // porque no ha llegado el evento WebSocket
    const lastCallProps =
      MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
    expect(lastCallProps.enDesgracia).toBe(false);
  });

  test("pasa enDesgracia={true} cuando el evento WebSocket lo indica", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [
            { secret_id: 10, revelado: true },
            { secret_id: 11, revelado: true },
          ],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Estado inicial
    let lastCallProps =
      MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
    expect(lastCallProps.enDesgracia).toBe(false);

    // Simular evento WebSocket que activa la desgracia
    const payload = {
      game_id: mockGameId,
      players_social_disgrace: [{ player_id: 1, desgracia_social: true }],
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payload),
      );
    });

    // Ahora debe ser true
    await waitFor(() => {
      lastCallProps =
        MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(true);
    });
  });

  test("pasa enDesgracia={false} si al menos un secreto no está revelado (sin evento WebSocket)", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [
            { secret_id: 10, revelado: true },
            { secret_id: 11, revelado: false },
          ],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    const lastCallProps =
      MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
    expect(lastCallProps.enDesgracia).toBe(false);
  });

  test("pasa enDesgracia={false} si no hay secretos", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    const lastCallProps =
      MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
    expect(lastCallProps.enDesgracia).toBe(false);
  });

  test("NO saltea el turno automáticamente cuando enDesgracia=true", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [{ secret_id: 10, revelado: true }],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 1, // Es el turno del jugador
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Activar desgracia mediante evento WebSocket
    const payload = {
      game_id: mockGameId,
      players_social_disgrace: [{ player_id: 1, desgracia_social: true }],
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payload),
      );
    });

    // Verificar que enDesgracia es true
    await waitFor(() => {
      const lastCallProps =
        MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(true);
    });

    // Dar tiempo para que se ejecute cualquier efecto
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Verificar que NO se llamó a las APIs de turno
    expect(Api.putData).not.toHaveBeenCalledWith(
      `robar/${mockGameId}/${mockPlayer.player_id}`,
      {},
    );
    expect(Api.putData).not.toHaveBeenCalledWith(
      `pasar_turno/${mockGameId}`,
      {},
    );
  });

  test("actualiza enDesgracia a true cuando llega el evento WebSocket", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [
            { secret_id: 10, revelado: false },
            { secret_id: 11, revelado: false },
          ],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Verificar estado inicial (enDesgracia = false)
    let lastCallProps =
      MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
    expect(lastCallProps.enDesgracia).toBe(false);

    // Simular evento WebSocket de desgracia social
    const payload = {
      game_id: mockGameId,
      players_social_disgrace: [{ player_id: 1, desgracia_social: true }],
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payload),
      );
    });

    // Verificar que enDesgracia se actualizó a true
    await waitFor(() => {
      lastCallProps =
        MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(true);
    });
  });

  test("actualiza enDesgracia a false cuando llega el evento WebSocket con false", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [{ secret_id: 10, revelado: true }],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Primero activar la desgracia
    const payloadTrue = {
      game_id: mockGameId,
      players_social_disgrace: [{ player_id: 1, desgracia_social: true }],
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payloadTrue),
      );
    });

    // Verificar que está en true
    await waitFor(() => {
      const lastCallProps =
        MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(true);
    });

    // Ahora simular evento WebSocket que cambia desgracia a false
    const payloadFalse = {
      game_id: mockGameId,
      players_social_disgrace: [{ player_id: 1, desgracia_social: false }],
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payloadFalse),
      );
    });

    // Verificar que enDesgracia se actualizó a false
    await waitFor(() => {
      const lastCallProps =
        MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
      expect(lastCallProps.enDesgracia).toBe(false);
    });
  });

  test("NO actualiza enDesgracia si el evento es para otro jugador", async () => {
    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [{ secret_id: 10, revelado: false }],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Verificar estado inicial
    const initialCallCount = MockPanelJugador.mock.calls.length;
    const initialProps = MockPanelJugador.mock.calls[initialCallCount - 1][0];
    expect(initialProps.enDesgracia).toBe(false);

    // Simular evento WebSocket para OTRO jugador
    const payload = {
      game_id: mockGameId,
      players_social_disgrace: [
        { player_id: 2, desgracia_social: true }, // Otro jugador
      ],
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payload),
      );
    });

    // Esperar un poco para asegurar que no hay cambios
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Verificar que enDesgracia NO cambió
    const finalCallProps =
      MockPanelJugador.mock.calls[MockPanelJugador.mock.calls.length - 1][0];
    expect(finalCallProps.enDesgracia).toBe(false);
  });

  test("maneja payload inválido del evento WebSocket sin crashear", async () => {
    const consoleWarnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => {});

    (Api.getData as vi.Mock).mockResolvedValue({
      players: [
        {
          player_id: 1,
          name: "Player1",
          avatar: "avatar1.png",
          hand_secrets: [],
          hand_cards: [],
        },
      ],
      current_turn_player_id: 2,
      draft_cards: [],
      turnos: [],
    });

    render(
      <InterfazPartida
        setScreen={mockSetScreen}
        gameId={mockGameId}
        player={mockPlayer}
        setGanadores={mockSetGanadores}
      />,
    );

    await waitFor(() => {
      expect(MockPanelJugador.mock.calls.length).toBeGreaterThan(0);
    });

    // Simular payload inválido (sin players_social_disgrace)
    const payloadInvalido = {
      game_id: mockGameId,
    };

    await act(async () => {
      websocketHandlers["desgracia_social_actualizada"]?.forEach((handler) =>
        handler(payloadInvalido),
      );
    });

    // Verificar que se llamó a console.warn
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      "Payload de desgracia_social_actualizada inválido:",
      payloadInvalido,
    );

    consoleWarnSpy.mockRestore();
  });
});
