import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import VotacionPYS from "./VotacionPYS";
import type { Player } from "./InterfazPartida";

vi.mock("../services/Websocket", () => {
  const handlers: Record<string, Function[]> = {};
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
  return { connectWebSocket, on, off, __handlers: handlers };
});

import * as WS from "../services/Websocket";

const emitWS = (event: string, payload?: any) => {
  const H = (WS as any).__handlers as Record<string, Function[]>;
  (H?.[event] ?? []).forEach((fn) => fn(payload));
};

const mockPlayers: Player[] = [
  {
    player_id: 1,
    player_name: "Alice",
    player_avatar: "/avatars/alice.png",
    player_secrets: [],
    player_cards: [],
  },
  {
    player_id: 2,
    player_name: "Bob",
    player_avatar: "/avatars/bob.png",
    player_secrets: [],
    player_cards: [],
  },
  {
    player_id: 3,
    player_name: "Charlie",
    player_avatar: "/avatars/charlie.png",
    player_secrets: [],
    player_cards: [],
  },
];

const myPlayerID = 1;

describe("VotacionPYS", () => {
  beforeEach(() => {
    const handlers = (WS as any).__handlers as Record<string, Function[]>;
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    (WS.off as any).mockClear?.();
  });

  it("no renderiza nada por defecto", () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);
    expect(screen.queryByText("Point Your Suspicions")).not.toBeInTheDocument();
  });

  it("inicia el estado de votación cuando el jugador vota", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    const votoPayload = {
      game_id: 1,
      voter_id: 1, // Soy yo
      target_player_id: 2,
      counts: { 2: 1 },
      total_votes: 1,
    };

    await act(async () => {
      emitWS("pys_voto_actualizado", votoPayload);
    });

    expect(
      await screen.findByText("Point Your Suspicions - Votación en Curso"),
    ).toBeInTheDocument();
    expect(screen.getByText("Votos totales: 1")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument(); // El votado
    expect(screen.getByText("1 voto")).toBeInTheDocument();
  });

  it("no muestra el panel de votación si otro vota y yo no he votado", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    const votoPayload = {
      game_id: 1,
      voter_id: 2, // No soy yo
      target_player_id: 3,
      counts: { 3: 1 },
      total_votes: 1,
    };

    await act(async () => {
      emitWS("pys_voto_actualizado", votoPayload);
    });

    expect(
      screen.queryByText("Point Your Suspicions - Votación en Curso"),
    ).not.toBeInTheDocument();
  });

  it("muestra el panel de votación si yo ya voté y otro vota", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    await act(async () => {
      emitWS("pys_voto_actualizado", {
        voter_id: 1,
        counts: { 2: 1 },
        total_votes: 1,
      });
    });

    expect(
      await screen.findByText("Point Your Suspicions - Votación en Curso"),
    ).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("1 voto")).toBeInTheDocument();

    await act(async () => {
      emitWS("pys_voto_actualizado", {
        voter_id: 2,
        counts: { 2: 1, 3: 1 },
        total_votes: 2,
      });
    });

    expect(
      screen.getByText("Point Your Suspicions - Votación en Curso"),
    ).toBeInTheDocument();
    expect(screen.getByText("Votos totales: 2")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("Charlie")).toBeInTheDocument();
    expect(screen.getAllByText("1 voto").length).toBe(2);
  });

  it("muestra los resultados cuando llega 'pys_resultados'", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    await act(async () => {
      emitWS("pys_voto_actualizado", {
        voter_id: 1,
        counts: { 2: 1 },
        total_votes: 1,
      });
    });

    expect(
      await screen.findByText("Point Your Suspicions - Votación en Curso"),
    ).toBeInTheDocument();

    const resultadosPayload = {
      game_id: 1,
      counts: { 2: 2, 3: 1 },
      winner_player_id: 2,
    };

    await act(async () => {
      emitWS("pys_resultados", resultadosPayload);
    });

    expect(
      screen.queryByText("Point Your Suspicions - Votación en Curso"),
    ).not.toBeInTheDocument();

    expect(
      await screen.findByText("Point Your Suspicions - Resultados"),
    ).toBeInTheDocument();
    expect(screen.getByText("Jugador más votado:")).toBeInTheDocument();

    const ganadorCard = screen
      .getByText("Bob", { selector: "p.nombre-ganador" })
      .closest(".ganador-card");
    expect(ganadorCard).toBeInTheDocument();
    expect(
      ganadorCard?.querySelector(".avatar-ganador[alt='Bob']"),
    ).toBeInTheDocument();

    expect(ganadorCard).toHaveTextContent("2 votos");

    expect(screen.getByText("Resultados completos:")).toBeInTheDocument();
    expect(screen.getByText("Charlie")).toBeInTheDocument();
  });

  it("oculta todos los paneles cuando llega 'revelar_secreto'", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    await act(async () => {
      emitWS("pys_resultados", {
        winner_player_id: 2,
        counts: { 2: 2 },
      });
    });

    expect(
      await screen.findByText("Point Your Suspicions - Resultados"),
    ).toBeInTheDocument();

    await act(async () => {
      emitWS("revelar_secreto", {});
    });

    expect(
      screen.queryByText("Point Your Suspicions - Resultados"),
    ).not.toBeInTheDocument();
  });

  it("resetea todo cuando empieza una nueva votación 'elegir_jugador_evento'", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    await act(async () => {
      emitWS("pys_resultados", {
        winner_player_id: 2,
        counts: { 2: 2 },
      });
    });

    expect(
      await screen.findByText("Point Your Suspicions - Resultados"),
    ).toBeInTheDocument();

    await act(async () => {
      emitWS("elegir_jugador_evento", {
        event_name: "point_your_suspicions_choose_player",
      });
    });

    expect(
      screen.queryByText("Point Your Suspicions - Resultados"),
    ).not.toBeInTheDocument();
  });

  it("no muestra el panel de resultados si YO soy el ganador", async () => {
    render(<VotacionPYS myPlayerID={myPlayerID} players={mockPlayers} />);

    const resultadosPayload = {
      game_id: 1,
      counts: { 1: 2, 3: 1 },
      winner_player_id: 1, // Yo soy el ganador
    };

    await act(async () => {
      emitWS("pys_resultados", resultadosPayload);
    });

    expect(
      screen.queryByText("Point Your Suspicions - Resultados"),
    ).not.toBeInTheDocument();
  });
});
