import { render, screen, act, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Card } from "./InterfazPartida";
import PanelJugador from "./PanelJugador";
import Api from "../services/Api";
import React, { useState } from "react";

// Mock del sistema de eventos WebSocket
const handlers: Record<string, Function[]> = {};

// Mock de la API
vi.mock("../services/Api", () => ({
  __esModule: true,
  default: {
    putData: vi.fn(),
  },
}));

vi.mock("../services/Websocket", () => ({
  connectWebSocket: vi.fn(),
  on: (event: string, handler: Function) => {
    handlers[event] = handlers[event] || [];
    handlers[event].push(handler);
  },
  off: (event: string, handler: Function) => {
    if (handlers[event]) {
      handlers[event] = handlers[event].filter((h) => h !== handler);
    }
  },
}));

describe("PanelJugador", () => {
  const gameId = 1;
  const myPlayerID = 10;

  const mockCards: Card[] = [
    { card_id: 1, description: "1" },
    { card_id: 2, description: "2" },
    { card_id: 3, description: "3" },
  ];

  let miTurno = true;
  let setMiTurno: React.Dispatch<React.SetStateAction<boolean>>;
  let myCards = mockCards;
  let setMyCards: React.Dispatch<React.SetStateAction<Card[]>>;
  let primerTurno = 10;
  let setPrimerTurno: React.Dispatch<React.SetStateAction<number | null>>;
  let descarteCompleto = false;
  let setDescarteCompleto: React.Dispatch<React.SetStateAction<boolean>>;

  beforeEach(() => {
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    miTurno = true;
    myCards = mockCards;
    setMiTurno = vi.fn((v) => {
      miTurno = typeof v === "function" ? (v as Function)(miTurno) : v;
    });
    setMyCards = vi.fn((v) => {
      myCards = typeof v === "function" ? (v as Function)(myCards) : v;
    });
    setPrimerTurno = vi.fn((v) => {
      primerTurno =
        typeof v === "function" ? (v as Function)(primerTurno) : (v as any);
    });
    descarteCompleto = false;
    setDescarteCompleto = vi.fn((v) => {
      descarteCompleto = typeof v === "function" ? v(descarteCompleto) : v;
    });
  });

  it("renderiza el panel con controles de turno y cartas", () => {
    render(
      <PanelJugador
        gameId={gameId}
        myPlayerID={myPlayerID}
        miTurno={true}
        setMiTurno={setMiTurno}
        myCards={mockCards}
        setMyCards={setMyCards}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto}
        onEndTurn={() => {}}
        onJugarCarta={() => {}}
        setPrimerTurno={setPrimerTurno}
        detectiveSetsByPlayer={{}}
      />,
    );

    // Aviso de turno y botón DESCARTAR
    expect(screen.getByText("ES TU TURNO:")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "DESCARTAR" }),
    ).toBeInTheDocument();

    // Cartas de la mano (alt por description)
    mockCards.forEach((card) => {
      const img = screen.getByAltText(`Carta ${card.description}`);
      expect(img).toBeInTheDocument();
      expect(img).toHaveClass("carta_mano carta_mano_mi_turno");
    });

    // Ya no hay secretos en PanelJugador
    expect(screen.queryByAltText(/Secreto/i)).not.toBeInTheDocument();
  });

  // Eliminado test duplicado con mock de setDescarteCompleto que no re-renderiza; se mantiene la versión con Wrapper más abajo.

  it("al recibir cambio_de_turno llama a setMiTurno con true", () => {
    render(
      <PanelJugador
        gameId={gameId}
        myPlayerID={myPlayerID}
        miTurno={false}
        setMiTurno={setMiTurno}
        setPrimerTurno={setPrimerTurno}
        myCards={mockCards}
        setMyCards={setMyCards}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto}
        onEndTurn={() => {}}
        onJugarCarta={() => {}}
        detectiveSetsByPlayer={{}}
      />,
    );

    act(() => {
      handlers["cambio_de_turno"].forEach((h) =>
        h({ new_turn_player_id: myPlayerID }),
      );
    });

    expect(setMiTurno).toHaveBeenCalledWith(true);
  });

  it("no muestra controles de turno si no es mi turno", () => {
    render(
      <PanelJugador
        gameId={gameId}
        myPlayerID={myPlayerID}
        miTurno={false}
        setMiTurno={setMiTurno}
        myCards={mockCards}
        setMyCards={setMyCards}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto}
        onEndTurn={() => {}}
        onJugarCarta={() => {}}
        setPrimerTurno={setPrimerTurno}
        detectiveSetsByPlayer={{}}
      />,
    );

    expect(screen.queryByText("ES TU TURNO:")).not.toBeInTheDocument();
    // No hay controles cuando no es mi turno
    expect(
      screen.queryByRole("button", { name: "DESCARTAR" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "TERMINAR TURNO" }),
    ).not.toBeInTheDocument();
  });

  it("al recibir jugador_descarto muestra solo el botón TERMINAR TURNO", () => {
    function Wrapper() {
      const [myCards, setMyCards] = useState(mockCards);
      const [descarteCompleto, setDescarteCompleto] = useState(false);
      const [miTurno, setMiTurno] = useState(true);

      return (
        <PanelJugador
          gameId={gameId}
          myPlayerID={myPlayerID}
          miTurno={miTurno}
          setMiTurno={setMiTurno}
          myCards={myCards}
          setMyCards={setMyCards}
          descarteCompleto={descarteCompleto}
          setDescarteCompleto={setDescarteCompleto}
          onEndTurn={() => {}}
          onJugarCarta={() => {}}
          setPrimerTurno={() => {}}
          detectiveSetsByPlayer={{}}
        />
      );
    }

    render(<Wrapper />);

    // Simular evento jugador_descarta
    act(() => {
      handlers["jugador_descarta"].forEach((h) =>
        h({ player_id: myPlayerID, remaining_hand: mockCards }),
      );
    });

    expect(
      screen.queryByRole("button", { name: "DESCARTAR" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "TERMINAR TURNO" }),
    ).toBeInTheDocument();
  });

  it("permite seleccionar cartas, descartar y luego mostrar terminar turno", async () => {
    function Wrapper() {
      const [myCards, setMyCards] = useState(mockCards);
      const [descarteCompleto, setDescarteCompleto] = useState(false);

      return (
        <PanelJugador
          gameId={gameId}
          myPlayerID={myPlayerID}
          miTurno={true}
          setMiTurno={() => {}}
          setPrimerTurno={() => {}}
          myCards={myCards}
          setMyCards={setMyCards}
          onEndTurn={() => {}}
          onJugarCarta={() => {}}
          descarteCompleto={descarteCompleto}
          setDescarteCompleto={setDescarteCompleto}
          detectiveSetsByPlayer={{}}
        />
      );
    }

    render(<Wrapper />);

    // Seleccionar carta
    const carta1 = screen.getByAltText("Carta 1");
    fireEvent.click(carta1);
    expect(carta1.classList.contains("carta_seleccionada")).toBe(true);

    // Botón DESCARTAR habilitado
    const botonDescartar = screen.getByRole("button", { name: "DESCARTAR" });
    expect((botonDescartar as HTMLButtonElement).disabled).toBe(false);

    // Click en DESCARTAR
    (Api.putData as any).mockResolvedValueOnce({});
    await act(async () => {
      fireEvent.click(botonDescartar);
    });

    // Debe llamar al API
    expect(Api.putData).toHaveBeenCalledWith("descartar", {
      player_id: myPlayerID,
      game_id: gameId,
      card_ids: [1],
    });

    // Simular cambio de estado de descarte
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "TERMINAR TURNO" }));
    });

    // Ahora aparece TERMINAR TURNO
    expect(
      screen.getByRole("button", { name: "TERMINAR TURNO" }),
    ).toBeInTheDocument();
  });
  it("actualiza la mano del jugador al recibir el evento 'jugador_repone'", () => {
    // 1. Definimos un Wrapper para controlar el estado de 'myCards'
    //    Usamos las 'mockCards' ("1", "2", "3") definidas en el 'describe'
    function Wrapper() {
      const [localMyCards, setLocalMyCards] = useState<Card[]>(mockCards);
      const [localDescarteCompleto, setLocalDescarteCompleto] = useState(false);
      const [localMiTurno, setLocalMiTurno] = useState(true);

      return (
        <PanelJugador
          gameId={gameId}
          myPlayerID={myPlayerID} // myPlayerID es 10
          miTurno={localMiTurno}
          setMiTurno={setLocalMiTurno}
          myCards={localMyCards}
          setMyCards={setLocalMyCards} // Pasamos el setState real
          descarteCompleto={localDescarteCompleto}
          setDescarteCompleto={setLocalDescarteCompleto}
          onEndTurn={() => {}}
          onJugarCarta={() => {}}
          setPrimerTurno={() => {}}
          detectiveSetsByPlayer={{}}
        />
      );
    }

    render(<Wrapper />);

    expect(screen.getByAltText("Carta 1")).toBeInTheDocument();
    expect(screen.getByAltText("Carta 2")).toBeInTheDocument();
    expect(screen.getByAltText("Carta 3")).toBeInTheDocument();

    const payloadManoNueva = {
      player_id: myPlayerID,
      new_player_hand: [
        {
          card_id: 100,
          card_type: "tipo",
          description: "nueva_A",
          discarded: false,
        },
        {
          card_id: 101,
          card_type: "tipo",
          description: "nueva_B",
          discarded: false,
        },
      ],
    };

    // 4. Simular la recepción del evento
    act(() => {
      handlers["jugador_repone"].forEach((h) => h(payloadManoNueva));
    });

    // Las cartas viejas ("1", "2", "3") ya no deben estar
    expect(screen.queryByAltText("Carta 1")).not.toBeInTheDocument();
    expect(screen.queryByAltText("Carta 2")).not.toBeInTheDocument();
    expect(screen.queryByAltText("Carta 3")).not.toBeInTheDocument();

    // Las cartas nuevas ("nueva_A", "nueva_B") deben aparecer
    expect(screen.getByAltText("Carta nueva_A")).toBeInTheDocument();
    expect(screen.getByAltText("Carta nueva_B")).toBeInTheDocument();

    const payloadOtroJugador = {
      player_id: 999, // ID de otro jugador
      new_player_hand: [
        {
          card_id: 200,
          card_type: "tipo",
          description: "carta_de_otro",
          discarded: false,
        },
      ],
    };

    act(() => {
      handlers["jugador_repone"].forEach((h) => h(payloadOtroJugador));
    });

    //Verificar que la mano no cambió
    expect(
      screen.queryByAltText("Carta carta_de_otro"),
    ).not.toBeInTheDocument();
    // Las cartas "nueva_A" y "nueva_B" deben seguir ahí
    expect(screen.getByAltText("Carta nueva_A")).toBeInTheDocument();
    expect(screen.getByAltText("Carta nueva_B")).toBeInTheDocument();
  });
});
