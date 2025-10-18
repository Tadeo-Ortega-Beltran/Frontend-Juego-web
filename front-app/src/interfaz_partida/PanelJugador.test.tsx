import { render, screen, act, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Card, Secret } from "./InterfazPartida";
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
      handlers[event] = handlers[event].filter(h => h !== handler);
    }
  },
}));

describe("PanelJugador", () => {
  // myPlayerID es number, y las cartas/secretos tienen description
  const gameId = 1
  const myPlayerID = 10;
  const mockCards: Card[] = [
    { card_id: 1, description: "1" },
    { card_id: 2, description: "2" },
    { card_id: 3, description: "3" },
  ];
  const mockSecrets: Secret[] = [
    { secret_id: 3, description: "3", revelado: false }, // asesino
    { secret_id: 10, description: "10", revelado: false },
  ];

  let miTurno = true;
  let setMiTurno: React.Dispatch<React.SetStateAction<boolean>>;
  let myCards = mockCards;
  let setMyCards: React.Dispatch<React.SetStateAction<Card[]>>;
  let mySecrets = mockSecrets;
  let setMySecrets: React.Dispatch<React.SetStateAction<Secret[]>>;
  let primerTurno = 10;
  let setPrimerTurno: React.Dispatch<React.SetStateAction<number>>;
  let descarteCompleto = false;
  let setDescarteCompleto: React.Dispatch<React.SetStateAction<boolean>>;


  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
    miTurno = true;
    myCards = mockCards;
    mySecrets = mockSecrets;
    setMiTurno = vi.fn(v => { miTurno = typeof v === "function" ? (v as Function)(miTurno) : v; });
    setMyCards = vi.fn(v => { myCards = typeof v === "function" ? (v as Function)(myCards) : v; });
    setMySecrets = vi.fn(v => { mySecrets = typeof v === "function" ? (v as Function)(mySecrets) : v; });
    setPrimerTurno = vi.fn(v => { primerTurno = typeof v === "function" ? (v as Function)(primerTurno) : v; });
    descarteCompleto = false;
    setDescarteCompleto = vi.fn((v) => {
      descarteCompleto = typeof v === "function" ? v(descarteCompleto) : v;
    });
  });

  it("renderiza el panel con controles de turno y cartas/secrets", () => {
    render(
      <PanelJugador
        gameId={gameId}
        myPlayerID={myPlayerID}
        miTurno={true}
        setMiTurno={setMiTurno}
        myCards={mockCards}
        setMyCards={setMyCards}
        mySecrets={mockSecrets}
        setMySecrets={setMySecrets}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto} 
      />
    );
    // Muestra aviso de turno y botón DESCARTAR
    expect(screen.getByText("ES TU TURNO:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "DESCARTAR" })).toBeInTheDocument();

    // Cartas de la mano (alt por description)
    mockCards.forEach(card => {
      expect(screen.getByAltText(`Carta ${card.description}`)).toBeInTheDocument();
      expect(screen.getByAltText(`Carta ${card.description}`)).toHaveClass("carta_mano carta_mano_mi_turno");
    });

    // Secrets (alt por description)
    mockSecrets.forEach(secret => {
      expect(screen.getByAltText(`Secreto ${secret.description}`)).toBeInTheDocument();
    });
    // Secret especial asesino/complice
    expect(screen.getByAltText("Secreto 3")).toHaveClass("carta_secreto asesino_complice");
  });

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
        mySecrets={mockSecrets}
        setMySecrets={setMySecrets}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto} 
      />
    );
    act(() => {
      handlers["cambio_de_turno"].forEach(h =>
        h({ new_turn_player_id: myPlayerID })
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
        mySecrets={mockSecrets}
        setMySecrets={setMySecrets}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto} 
      />
    );
    expect(screen.queryByText("ES TU TURNO:")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "DESCARTAR" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "TERMINAR TURNO" })).not.toBeInTheDocument();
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
          mySecrets={mockSecrets}
          setMySecrets={() => {}}
          descarteCompleto={descarteCompleto}
          setDescarteCompleto={setDescarteCompleto}
          onEndTurn={() => {}}
          onJugarCarta={() => {}}
          setPrimerTurno={() => {}}
        />
      );
    }

    render(<Wrapper />);

    // Simular evento jugador_descarta
    act(() => {
      handlers["jugador_descarta"].forEach(h =>
        h({ player_id: myPlayerID, remaining_hand: mockCards })
      );
    });

    expect(screen.queryByRole("button", { name: "DESCARTAR" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "TERMINAR TURNO" })).toBeInTheDocument();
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
          mySecrets={mockSecrets}
          setMySecrets={() => {}}
          onEndTurn={() => {}}
          onJugarCarta={() => {}}
          descarteCompleto={descarteCompleto}
          setDescarteCompleto={setDescarteCompleto}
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
    expect(botonDescartar.disabled).toBe(false);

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
    expect(screen.getByRole("button", { name: "TERMINAR TURNO" })).toBeInTheDocument();
  });

});
