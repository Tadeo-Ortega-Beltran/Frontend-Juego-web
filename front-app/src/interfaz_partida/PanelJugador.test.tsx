import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Card, Secret } from "./InterfazPartida";
import PanelJugador from "./PanelJugador";
import Api from "../services/Api";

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

  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
    miTurno = true;
    myCards = mockCards;
    mySecrets = mockSecrets;
    setMiTurno = vi.fn(v => { miTurno = typeof v === "function" ? (v as Function)(miTurno) : v; });
    setMyCards = vi.fn(v => { myCards = typeof v === "function" ? (v as Function)(myCards) : v; });
    setMySecrets = vi.fn(v => { mySecrets = typeof v === "function" ? (v as Function)(mySecrets) : v; });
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

  it("al recibir jugador_descarto muestra solo el botón TERMINAR TURNO", () => {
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
      />
    );
    // Simular evento jugador_descarto
    act(() => {
      handlers["jugador_descarto"].forEach(h =>
        h({ player_id: myPlayerID })
      );
    });
    expect(screen.queryByRole("button", { name: "DESCARTAR" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "TERMINAR TURNO" })).toBeInTheDocument();
  });

  it("al recibir jugador_repone actualiza las cartas de la mano", () => {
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
      />
    );
    const nuevasCartas: Card[] = [{ card_id: 99, description: "99" }];
    act(() => {
      handlers["jugador_repone"].forEach(h =>
        h({ player_id: myPlayerID, deck_r: nuevasCartas })
      );
    });
    // Debe haberse llamado el setter de cartas
    expect(setMyCards).toHaveBeenCalledWith(nuevasCartas);
  });

  it("al recibir cambio_de_turno llama a setMiTurno con true", () => {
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
      />
    );
    act(() => {
      handlers["cambio_de_turno"].forEach(h =>
        h({ player_id: myPlayerID })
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
      />
    );
    expect(screen.queryByText("ES TU TURNO:")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "DESCARTAR" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "TERMINAR TURNO" })).not.toBeInTheDocument();
  });

  it("permite seleccionar cartas y descartar correctamente", async () => {
    const user = userEvent.setup();
    const putDataMock = (Api as any).putData;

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
      />
    );

    // Selecciona la primera carta
    const carta1 = screen.getByAltText("Carta 1");
    await act(async () => {
      await user.click(carta1);
    });
    // Debe tener la clase "carta_seleccionada"
    expect(carta1).toHaveClass("carta_seleccionada");

    // Click en DESCARTAR
    const botonDescartar = screen.getByRole("button", { name: "DESCARTAR" });
    await act(async () => {
      await user.click(botonDescartar);
    });

    // Verifica que se llamó al endpoint correcto
    expect(putDataMock).toHaveBeenCalledWith("descartar", {
      player_id: myPlayerID,
      game_id: gameId,
      card_ids: [1],
    });

    // Verifica que se eliminaron las cartas localmente
    expect(setMyCards).toHaveBeenCalledWith(
      expect.not.arrayContaining([{ card_id: 1, description: "1" }])
    );

    // Verifica que limpió la selección y marcó descarteCompleto
    expect(screen.queryByRole("button", { name: "DESCARTAR" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "TERMINAR TURNO" })).toBeInTheDocument();
  });
});