import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import type { Card } from "./InterfazPartida.tsx";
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
      handlers[event] = handlers[event].filter((h) => h !== handler);
    }
  },
  connectWebSocket: vi.fn(),
}));

describe("Barajas", () => {
  beforeEach(() => {
    Object.keys(handlers).forEach((key) => delete handlers[key]);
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

    mockDraft.forEach((card) => {
      const img = screen.getByAltText(`Carta ${card.description}`);
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute("src", `/cartas/${card.description}.png`);
    });
  });

  it("actualiza la carta cuando llega el evento jugador_descarta", async () => {
    render(<Barajas draft_cards={[]} />);
    const payload = {
      discarded_cards: [
        { description: 4 },
        { description: 9 },
        { description: 12 },
      ],
    };

    await act(async () => {
      handlers["jugador_descarta"].forEach((h) => h(payload));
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
      handlers["jugador_descarta"].forEach((h) => h({ discarded_cards: [] }));
    });

    let lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");

    // Evento sin discarded_cards
    await act(async () => {
      handlers["jugador_descarta"].forEach((h) => h({}));
    });

    lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");
  });

  const TestWrapper = ({ initialDraft = [] }) => {
    const [draftCards, setDraftCards] = useState<Card[]>(initialDraft);

    return (
      <Barajas
        draft_cards={draftCards}
        setDraftCards={setDraftCards}
        myPlayerID={1}
        gameId={100}
      />
    );
  };

  it("Actualiza las cartas de draft cuando recibe el evento 'robar_draft'", async () => {
    render(<TestWrapper initialDraft={[]} />);

    expect(screen.queryByAltText(/Carta .*/)).not.toBeInTheDocument();

    const payload = {
      game_id: 100,
      draft_cards: [
        { card_id: 10, card_type: "TipoA", description: "carta_draft_1" },
        { card_id: 11, card_type: "TipoB", description: "carta_draft_2" },
      ],
    };

    await act(async () => {
      handlers["robar_draft"].forEach((h) => h(payload));
    });

    const card1 = screen.getByAltText("Carta carta_draft_1");
    const card2 = screen.getByAltText("Carta carta_draft_2");

    expect(card1).toBeInTheDocument();
    expect(card1).toHaveAttribute("src", "/cartas/carta_draft_1.png");
    expect(card2).toBeInTheDocument();
    expect(card2).toHaveAttribute("src", "/cartas/carta_draft_2.png");

    const payload_wrong_game = {
      game_id: 999, // ID de partida incorrecto
      draft_cards: [
        { card_id: 20, card_type: "TipoC", description: "otra_carta" },
      ],
    };

    await act(async () => {
      handlers["robar_draft"].forEach((h) => h(payload_wrong_game));
    });

    // Verificar que la carta del otro juego NO se renderizó
    expect(screen.queryByAltText("Carta otra_carta")).not.toBeInTheDocument();
  });
});
