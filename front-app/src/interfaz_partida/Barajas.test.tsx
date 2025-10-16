import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Barajas from "./Barajas.tsx";

// Mock básico para el sistema de eventos Websocket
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
  connectWebSocket: vi.fn(),
}));

describe("Barajas", () => {
  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
  });

  it("renderiza el contenedor y las imágenes iniciales", () => {
    render(<Barajas draft_cards={[]} />);

    const contenedor = document.getElementById("barajas");
    expect(contenedor).toBeInTheDocument();

    const draw = screen.getByAltText("mazo");
    expect(draw).toBeInTheDocument();
    expect(draw).toHaveAttribute("src", "/cartas/deck_izq.png");

    const lastCard = screen.getByAltText("última carta");
    expect(lastCard).toBeInTheDocument();
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");
  });

  it("muestra las cartas de draft_cards si existen", () => {
    const mockDraft = [
      { card_id: 1, description: "2" },
      { card_id: 2, description: "3" },
      { card_id: 3, description: "4" },
    ];

    render(<Barajas draft_cards={mockDraft} />);

    mockDraft.forEach(card => {
      const img = screen.getByAltText(`Carta ${card.description}`);
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute("src", `/cartas/${card.description}.png`);
    });
  });

  it("actualiza la carta cuando llega el evento jugador_descarta", async () => {
    render(<Barajas draft_cards={[]} />);
    const payload = { discarded_cards: [{description: 4},{description: 9},{description: 12}] };

    await act(async () => {
      handlers["jugador_descarta"].forEach(h => h(payload));
    });

    await waitFor(() => {
      const lastCard = screen.getByAltText("última carta");
      expect(lastCard).toHaveAttribute("src", "/cartas/12.png");
    });
  });

  it("no cambia la carta si deck_d está vacío o no existe", async () => {
    render(<Barajas draft_cards={[]} />);

    // Evento con lista vacía
    await act(async () => {
      handlers["jugador_descarta"].forEach(h => h({ discarded_cards: [] }));
    });

    let lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");

    // Evento sin discarded_cards
    await act(async () => {
      handlers["jugador_descarta"].forEach(h => h({}));
    });

    lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");
  });
});

