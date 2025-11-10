import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import { vi, describe, expect, beforeEach, it } from "vitest";
import SeleccionarJugador from "./SeleccionarJugador";
import Api from "../services/Api";

// Mock persistente de WebSocket
const handlers = {};

vi.mock("../services/Websocket", () => ({
  on: (event, handler) => {
    handlers[event] = handlers[event] || [];
    handlers[event].push(handler);
  },
  off: (event, handler) => {
    if (handlers[event]) {
      handlers[event] = handlers[event].filter((h) => h !== handler);
    }
  },
}));

// Mock de la API
vi.mock("../services/Api", () => ({
  default: {
    putData: vi.fn(),
  },
}));

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

describe("SeleccionarJugador", () => {
  const myPlayerID = 1;
  const players = [
    { player_id: 1, player_name: "Pablo", player_avatar: "pablo.png" },
    { player_id: 2, player_name: "Ana", player_avatar: "ana.png" },
    { player_id: 3, player_name: "Luis", player_avatar: "luis.png" },
  ];

  const mockedPutData = (Api as any).putData as ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Limpieza entre tests
    Object.keys(handlers).forEach((k) => delete handlers[k]);
    vi.clearAllMocks();
  });

  it("muestra el popup solo al jugador correcto cuando recibe el evento", async () => {
    render(<SeleccionarJugador myPlayerID={myPlayerID} players={players} />);

    // Simular evento WebSocket dirigido al jugador 1 (Pablo)
    act(() => {
      handlers["elegir_jugador_set"].forEach((h) =>
        h({
          actor_player_id: myPlayerID, // Este jugador debería verlo
          set_id: 42,
          game_id: 123,
        })
      );
    });

    // Verificar que aparece el popup y los otros jugadores
    expect(await screen.findByText("Seleccionar Jugador")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Luis")).toBeInTheDocument();
    expect(screen.queryByText("Pablo")).not.toBeInTheDocument(); // No debe mostrarse a sí mismo
  });

  it("no muestra nada si el evento no es para este jugador", async () => {
    render(<SeleccionarJugador myPlayerID={myPlayerID} players={players} />);

    // Simular evento para otro jugador
    act(() => {
      handlers["elegir_jugador_set"].forEach((h) =>
        h({
          actor_player_id: 999, // No es Pablo
          set_id: 10,
          game_id: 50,
        })
      );
    });

    // No debería renderizar el popup
    await waitFor(() => {
      expect(screen.queryByText("Seleccionar Jugador")).toBeNull();
    });
  });

  it("envía correctamente el request al elegir un jugador", async () => {
    mockedPutData.mockResolvedValueOnce({ ok: true });  

    render(<SeleccionarJugador myPlayerID={myPlayerID} players={players} />);

    // Activar el evento
    act(() => {
      handlers["elegir_jugador_set"].forEach((h) =>
        h({
          actor_player_id: myPlayerID,
          set_id: 7,
          game_id: 99,
        })
      );
    });

    // Hacer clic en el botón “Elegir” del jugador Ana
    const anaCard = screen.getByText("Ana").closest(".jugadorCard")!;
    const button = within(anaCard).getByText("Elegir");

    await act(async () => {
      fireEvent.click(button);
    });

    // Verificar que se envía correctamente a la API
    expect(Api.putData).toHaveBeenCalledWith("elegir_jugador_set", {
      player_id: myPlayerID,
      game_id: 99,
      set_id: 7,
      target_player_id: 2, // Ana
    });
  });

  it("muestra el mensaje de espectador cuando otro jugador está eligiendo", async () => {
    render(<SeleccionarJugador myPlayerID={myPlayerID} players={players} />);

    act(() => {
      handlers["elegir_jugador_set"].forEach((h) =>
        h({
          actor_player_id: 2,
          set_id: 10,
          game_id: 50,
        })
      );
    });

    expect(await screen.findByText("Ana está seleccionando un jugador")).toBeInTheDocument();
    expect(screen.getByAltText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
  });

  it("quita el mensaje de espectador cuando llega el evento elegir_secreto_set", async () => {
    render(<SeleccionarJugador myPlayerID={myPlayerID} players={players} />);

    act(() => {
      handlers["elegir_jugador_set"].forEach((h) =>
        h({
          actor_player_id: 3,
          set_id: 22,
          game_id: 11,
        })
      );
    });

    expect(await screen.findByText("Luis está seleccionando un jugador")).toBeInTheDocument();

    act(() => {
      handlers["elegir_secreto_set"].forEach((h) => h());
    });

    await waitFor(() => {
      expect(screen.queryByText("Luis está seleccionando un jugador")).toBeNull();
    });
  });
});
