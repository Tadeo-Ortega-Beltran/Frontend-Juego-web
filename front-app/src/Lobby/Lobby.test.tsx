import { render, screen, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Lobby from "./Lobby";
import Api from "../services/Api";
import { on } from "../services/Websocket";

vi.mock("../services/Api", () => ({
  default: {
    getData: vi.fn().mockResolvedValue({}),
    putData: vi.fn().mockRejectedValue({}),
  },
}));

vi.mock("../services/Websocket", () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

describe("Lobby Component", () => {
  const mockSetScreen = vi.fn();
  const game_id = 1;
  const player = { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" };

  beforeEach(() => {
  vi.clearAllMocks();
  });

  it("muestra el lobby al host con el boton", async () => {
    (Api.getData as any).mockResolvedValueOnce({
        game_id: 1,
        players: [
            { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" },
            { player_id: 2, name: "Juan", avatar: "../assets/avatar/0.jpg" }
        ],
        max_players: 6,
        min_players: 2,
        host_id: 1
    });

    render(< Lobby setScreen={mockSetScreen} player={player} gameId={game_id}/>);

    await waitFor(() => {
        expect(screen.getByText("SALA DE ESPERA")).toBeInTheDocument();
        expect(screen.getByText("Pablo")).toBeInTheDocument();
        expect(screen.getByText("Juan")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Iniciar Partida/i })).toBeInTheDocument();
    });
  })

  it("muestra mensaje de espera si no es host", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [
        { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" },
        { player_id: 2, name: "Juan", avatar: "../assets/avatar/0.jpg" }
      ],
      max_players: 6,
      min_players: 2,
      host_id: 2
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} />);

    await waitFor(() => {
      expect(screen.getByText("SALA DE ESPERA")).toBeInTheDocument();
      expect(screen.getByText("Pablo")).toBeInTheDocument();
      expect(screen.getByText("Juan")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Iniciar Partida/i })).not.toBeInTheDocument();
      expect(screen.getByText(/Espera a que el host inicie la partida/i)).toBeInTheDocument();
    });
  });

  it("deshabilita el botón si hay menos jugadores que el mínimo", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [
        { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" }
      ],
      max_players: 6,
      min_players: 2,
      host_id: 1
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} />);

    await waitFor(() => {
      const btn = screen.getByRole("button", { name: /Iniciar Partida/i });
      expect(btn).toBeDisabled();  // 👈 bloqueado
    });
  });

  it("habilita el botón si hay jugadores suficientes", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [
        { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" },
        { player_id: 2, name: "Juan", avatar: "../assets/avatar/0.jpg" }
      ],
      max_players: 6,
      min_players: 2,
      host_id: 1
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} />);

    await waitFor(() => {
      const btn = screen.getByRole("button", { name: /Iniciar Partida/i });
      expect(btn).not.toBeDisabled();  // 👈 habilitado
    });
  });

  it("se suscribe al websocket y agrega un nuevo jugador que se unio", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [
        { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" },
      ],
      max_players: 6,
      min_players: 2,
      host_id: 1
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} />);

    await waitFor(() => {
      expect(screen.getByText("Pablo")).toBeInTheDocument();
      expect(screen.queryByText("Juan")).not.toBeInTheDocument();
    })

    // Recuperar handler registrado con on("jugador_entro_lobby")
    const handleJugadorSeUnio = (on as any).mock.calls.find(
      (call: any[]) => call[0] === "jugador_entro_lobby"
    )[1];

    // Simular nuevo jugador
    act(() => {
      handleJugadorSeUnio({
        player_id: 2,
        player_name: "Juan",
        player_avatar: "../assets/avatar/1.jpg",
      });
    });

    // Esperar que se renderice Juan
    await waitFor(() => {
      expect(screen.getByText("Juan")).toBeInTheDocument();
      expect(screen.getByText(/Jugadores Conectados: 2\/6/i)).toBeInTheDocument();
    });
  });

  it("llama a la API y cambia la pantalla cuando el host inicia la partida", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [
        { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" },
        { player_id: 2, name: "Juan", avatar: "../assets/avatar/0.jpg" }
      ],
      max_players: 6,
      min_players: 2,
      host_id: 1
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} />);

    const btn = await screen.findByRole("button", { name: /Iniciar Partida/i });
    await act(async () => btn.click());

    expect(Api.putData).toHaveBeenCalledWith(`iniciar_partida/${game_id}`, {});
    expect(mockSetScreen).toHaveBeenCalledWith("lobby");
  });

  it("cambia la pantalla cuando llega el evento 'partida_empieza'", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [{ player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" }],
      max_players: 6,
      min_players: 2,
      host_id: 1
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} />);

    // Buscar el handler registrado
    const handleIniciar = (on as any).mock.calls.find(
      (call: any[]) => call[0] === "partida_empieza"
    )[1];

    // Simular el evento dentro de act
    await act(async () => {
      handleIniciar({});
    });

    // Esperar que el estado se haya aplicado
    await waitFor(() => {
      expect(mockSetScreen).toHaveBeenCalledWith("interfaz_partida");
    });
  });

})