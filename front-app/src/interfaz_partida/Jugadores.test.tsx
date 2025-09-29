import { render, screen, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Player, Secret, Card } from "./InterfazPartida";
import Jugadores from "./Jugadores";

// Mock del sistema de eventos WebSocket
const handlers: Record<string, Function[]> = {};

vi.mock("../services/Websocket", () => ({
  connectWebSocket: vi.fn(),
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

const mockPlayers: Player[] = [
  {
    player_id: 1,
    player_name: "Alice",
    player_avatar: "brent", // Uno de los avatares válidos
    player_secrets: [
      { secret_id: 101, secret_type: 1, revelado: false },
      { secret_id: 102, secret_type: 2, revelado: false },
    ],
    player_cards: [
      { card_id: 201 },
      { card_id: 202 },
    ],
  },
  {
    player_id: 2,
    player_name: "Bob",
    player_avatar: "quin", // Otro avatar válido
    player_secrets: [
      { secret_id: 103, secret_type: 1, revelado: false },
      { secret_id: 104, secret_type: 2, revelado: true },
    ],
    player_cards: [
      { card_id: 203 },
      { card_id: 204 },
    ],
  },
];

describe("Jugadores", () => {
  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
  });

  it("renderiza exactamente 6 slots, completos y vacíos", () => {
    render(
      <Jugadores
        players={mockPlayers}
        myPlayerID="Alice"
        asesino="Eve"
        complice="Bob"
        primerTurno="Alice"
      />
    );

    // 6 slots (jugadores o vacíos)
    for (let i = 0; i < 6; i++) {
      expect(screen.getByTestId(`player-slot-${i}`)).toBeInTheDocument();
    }

    // 2 jugadores completos, 4 vacíos
    expect(screen.getAllByRole("img", { name: /Avatar de Alice|Avatar de Bob/ }).length).toBe(2);
    expect(screen.getAllByRole("img", { name: /Avatar de/ }).length).toBe(2);
    expect(screen.getAllByRole("img", { name: /Avatar de/ }).length).toBe(2);
    expect(screen.getAllByText((content, node) => {
      return node?.className === "jugador-nick" && (content === "Alice" || content === "Bob")
    }).length).toBe(2);
    expect(screen.getAllByText((content) => content === "Alice" || content === "Bob").length).toBeGreaterThanOrEqual(2);

    // Slots vacíos tienen la clase adecuada
    for (let i = mockPlayers.length; i < 6; i++) {
      const slot = screen.getByTestId(`player-slot-${i}`);
      expect(slot.className).toContain("jugador-vacio");
    }
  });

  it("renderiza 3 cartas de secreto para cada jugador", () => {
    render(
      <Jugadores
        players={mockPlayers}
        myPlayerID="Alice"
        asesino="Eve"
        complice="Bob"
        primerTurno="Alice"
      />
    );
    // Para cada jugador, debe haber 3 imágenes de secreto
    mockPlayers.forEach((player, i) => {
      const slot = screen.getByTestId(`player-slot-${i}`);
      // Buscar las cartas de secreto dentro del slot
      const secretos = slot.querySelectorAll("img.secreto_jugadores");
      expect(secretos.length).toBe(3);
      // Opcional: verifica que el src sea el esperado
      secretos.forEach(s =>
        expect(s.getAttribute("src")).toBe("src/assets/cartas/05.png")
      );
    });
  });

  it("el jugador con el turno actual tiene la clase jugador-turno", () => {
    render(
      <Jugadores
        players={mockPlayers}
        myPlayerID="Alice"
        asesino="Eve"
        complice="Bob"
        primerTurno="Alice"
      />
    );
    const aliceSlot = screen.getByTestId("player-slot-0");
    expect(aliceSlot.className).toContain("jugador-turno");
    const bobSlot = screen.getByTestId("player-slot-1");
    expect(bobSlot.className).not.toContain("jugador-turno");
  });

  it("al recibir el evento cambio_de_turno actualiza el turno visual", () => {
    render(
      <Jugadores
        players={mockPlayers}
        myPlayerID="Alice"
        asesino="Eve"
        complice="Bob"
        primerTurno="Alice"
      />
    );
    const aliceSlot = screen.getByTestId("player-slot-0");
    const bobSlot = screen.getByTestId("player-slot-1");
    expect(aliceSlot.className).toContain("jugador-turno");
    expect(bobSlot.className).not.toContain("jugador-turno");

    act(() => {
      handlers["cambio_de_turno"].forEach(h => h({ game_id: "1", player_id: "Bob" }));
    });

    expect(screen.getByTestId("player-slot-1").className).toContain("jugador-turno");
    expect(screen.getByTestId("player-slot-0").className).not.toContain("jugador-turno");
  });

  it("si myPlayerID es asesino o complice, marca a ambos roles", () => {
  const players: Player[] = [
    {
      player_id: 1,
      player_name: "Alice",
      player_avatar: "marple",
      player_secrets: [],
      player_cards: [],
    },
    {
      player_id: 2,
      player_name: "Eve",
      player_avatar: "brent",
      player_secrets: [],
      player_cards: [],
    },
    {
      player_id: 3,
      player_name: "Bob",
      player_avatar: "quin",
      player_secrets: [],
      player_cards: [],
    },
  ];

  render(
    <Jugadores
      players={players}
      myPlayerID="Eve"
      asesino="Eve"
      complice="Bob"
      primerTurno="Eve"
    />
  );
  const eveSlot = screen.getByTestId("player-slot-1");
  const bobSlot = screen.getByTestId("player-slot-2");
  expect(eveSlot.className).toContain("jugador_asesino_complice");
  expect(bobSlot.className).toContain("jugador_asesino_complice");
  // Alice no debe estar marcada
  const aliceSlot = screen.getByTestId("player-slot-0");
  expect(aliceSlot.className).not.toContain("jugador_asesino_complice");
});
});