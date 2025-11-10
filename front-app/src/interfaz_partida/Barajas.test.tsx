import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import type { Card } from "./InterfazPartida.tsx";
import Barajas from "./Barajas.tsx";
import userEvent from "@testing-library/user-event";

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

// Mock para SetActual
vi.mock("../SetActual/SetActual", () => ({
  default: () => <div data-testid="set-actual">SetActual Mock</div>,
}));

// Mock para Api
const mockPutData = vi.fn();
vi.mock("../services/Api", () => ({
  default: {
    putData: (...args: any[]) => mockPutData(...args),
  },
}));

describe("Barajas", () => {
  beforeEach(() => {
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    mockPutData.mockClear();
  });

  it("renderiza el contenedor y las imágenes iniciales", () => {
    render(
      <Barajas
        draft_cards={[]}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={false}
        setDrawDraft={vi.fn()}
      />,
    );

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
    const mockDraft: Card[] = [
      { card_id: 1, description: "2", card_type: "test", discarded: false },
      { card_id: 2, description: "3", card_type: "test", discarded: false },
      { card_id: 3, description: "4", card_type: "test", discarded: false },
    ];

    render(
      <Barajas
        draft_cards={mockDraft}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={false}
        setDrawDraft={vi.fn()}
      />,
    );

    mockDraft.forEach((card) => {
      const img = screen.getByAltText(`Carta ${card.description}`);
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute("src", `/cartas/${card.description}.png`);
    });
  });

  it("actualiza la carta cuando llega el evento jugador_descarta", async () => {
    const mockSetDrawDraft = vi.fn();

    render(
      <Barajas
        draft_cards={[]}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={false}
        setDrawDraft={mockSetDrawDraft}
      />,
    );

    const payload = {
      player_id: 1,
      discarded_cards: [
        { description: 4 },
        { description: 9 },
        { description: 12 },
      ],
    };

    await act(async () => {
      handlers["jugador_descarta"]?.forEach((h) => h(payload));
    });

    await waitFor(() => {
      const lastCard = screen.getByAltText("última carta");
      expect(lastCard).toHaveAttribute("src", "/cartas/12.png");
    });

    // Verificar que se habilitó el drawDraft porque el player_id coincide
    expect(mockSetDrawDraft).toHaveBeenCalledWith(true);
  });

  it("actualiza última carta pero NO habilita draft si es otro jugador quien descarta", async () => {
    const mockSetDrawDraft = vi.fn();

    render(
      <Barajas
        draft_cards={[]}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={false}
        setDrawDraft={mockSetDrawDraft}
      />,
    );

    const payload = {
      player_id: 2, // Otro jugador
      discarded_cards: [{ description: 7 }],
    };

    await act(async () => {
      handlers["jugador_descarta"]?.forEach((h) => h(payload));
    });

    await waitFor(() => {
      const lastCard = screen.getByAltText("última carta");
      expect(lastCard).toHaveAttribute("src", "/cartas/7.png");
    });

    // NO debería habilitar el draft porque no soy yo
    expect(mockSetDrawDraft).not.toHaveBeenCalled();
  });

  it("no cambia la carta si discarded_cards está vacío o no existe", async () => {
    render(
      <Barajas
        draft_cards={[]}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={false}
        setDrawDraft={vi.fn()}
      />,
    );

    // Evento con lista vacía
    await act(async () => {
      handlers["jugador_descarta"]?.forEach((h) => h({ discarded_cards: [] }));
    });

    let lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");

    // Evento sin discarded_cards
    await act(async () => {
      handlers["jugador_descarta"]?.forEach((h) => h({}));
    });

    lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "/cartas/1.png");
  });

  const TestWrapper = ({
    initialDraft = [],
    initialDrawDraft = false,
    testGameId = 100,
    testPlayerId = 1,
  }) => {
    const [draftCards, setDraftCards] = useState<Card[]>(initialDraft);
    const [drawDraft, setDrawDraft] = useState(initialDrawDraft);

    return (
      <Barajas
        draft_cards={draftCards}
        setDraftCards={setDraftCards}
        myPlayerID={testPlayerId}
        gameId={testGameId}
        drawDraft={drawDraft}
        setDrawDraft={setDrawDraft}
      />
    );
  };

  it("actualiza las cartas de draft cuando recibe el evento 'robar_draft'", async () => {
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
      handlers["robar_draft"]?.forEach((h) => h(payload));
    });

    const card1 = screen.getByAltText("Carta carta_draft_1");
    const card2 = screen.getByAltText("Carta carta_draft_2");

    expect(card1).toBeInTheDocument();
    expect(card1).toHaveAttribute("src", "/cartas/carta_draft_1.png");
    expect(card2).toBeInTheDocument();
    expect(card2).toHaveAttribute("src", "/cartas/carta_draft_2.png");
  });

  it("NO actualiza las cartas de draft si el game_id es diferente", async () => {
    render(<TestWrapper initialDraft={[]} testGameId={100} />);

    const payload_wrong_game = {
      game_id: 999, // ID de partida incorrecto
      draft_cards: [
        { card_id: 20, card_type: "TipoC", description: "otra_carta" },
      ],
    };

    await act(async () => {
      handlers["robar_draft"]?.forEach((h) => h(payload_wrong_game));
    });

    // Verificar que la carta del otro juego NO se renderizó
    expect(screen.queryByAltText("Carta otra_carta")).not.toBeInTheDocument();
  });

  it("deshabilita draft cuando llega el evento 'cambio_de_turno'", async () => {
    const TestWrapperWithDraft = () => {
      const [draftCards, setDraftCards] = useState<Card[]>([]);
      const [drawDraft, setDrawDraft] = useState(true); // Inicialmente habilitado

      return (
        <>
          <Barajas
            draft_cards={draftCards}
            setDraftCards={setDraftCards}
            myPlayerID={1}
            gameId={100}
            drawDraft={drawDraft}
            setDrawDraft={setDrawDraft}
          />
          <div data-testid="draft-status">
            {drawDraft ? "enabled" : "disabled"}
          </div>
        </>
      );
    };

    render(<TestWrapperWithDraft />);

    // Verificar estado inicial
    expect(screen.getByTestId("draft-status")).toHaveTextContent("enabled");

    // Simular cambio de turno
    await act(async () => {
      handlers["cambio_de_turno"]?.forEach((h) => h({}));
    });

    await waitFor(() => {
      expect(screen.getByTestId("draft-status")).toHaveTextContent("disabled");
    });
  });

  it("NO llama a la API si drawDraft es false", async () => {
    const user = userEvent.setup();
    const mockDraft: Card[] = [
      { card_id: 1, description: "5", card_type: "test", discarded: false },
    ];

    render(
      <Barajas
        draft_cards={mockDraft}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={false} // Draft deshabilitado
        setDrawDraft={vi.fn()}
      />,
    );

    const draftCard = screen.getByAltText("Carta 5");
    await user.click(draftCard);

    // No debería llamar a la API
    expect(mockPutData).not.toHaveBeenCalled();
  });

  it("llama a la API correctamente cuando drawDraft es true y se hace click", async () => {
    const user = userEvent.setup();
    mockPutData.mockResolvedValueOnce({});

    const mockDraft: Card[] = [
      { card_id: 42, description: "8", card_type: "test", discarded: false },
    ];

    render(
      <Barajas
        draft_cards={mockDraft}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={true} // Draft habilitado
        setDrawDraft={vi.fn()}
      />,
    );

    const draftCard = screen.getByAltText("Carta 8");
    await user.click(draftCard);

    // Debería llamar a la API con los datos correctos
    expect(mockPutData).toHaveBeenCalledWith("robar_draft", {
      game_id: 100,
      player_id: 1,
      card_id: 42,
    });
  });

  it("maneja errores al robar del draft", async () => {
    const user = userEvent.setup();
    const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    mockPutData.mockRejectedValueOnce(new Error("API Error"));

    const mockDraft: Card[] = [
      { card_id: 99, description: "10", card_type: "test", discarded: false },
    ];

    render(
      <Barajas
        draft_cards={mockDraft}
        setDraftCards={vi.fn()}
        myPlayerID={1}
        gameId={100}
        drawDraft={true}
        setDrawDraft={vi.fn()}
      />,
    );

    const draftCard = screen.getByAltText("Carta 10");
    await user.click(draftCard);

    await waitFor(() => {
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "Error al actualizar y pedir draft card",
        expect.any(Error),
      );
    });

    consoleLogSpy.mockRestore();
  });
});
