import { render, screen, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Lobby from "./Lobby";
import Api from "../services/Api";
import { on } from "../services/Websocket";

vi.mock("../services/Api", () => ({
  default: {
    getData: vi.fn().mockResolvedValue({}),
    putData: vi.fn().mockRejectedValue({}),
    deleteData: vi.fn().mockResolvedValue({}),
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
  const wsId = "wsId";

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

    render(< Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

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

  it("llama a la API y vuelve a homepage al presionar Abandonar Partida", async () => {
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

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={"123"} />);

    const abandonarBtn = await screen.findByRole("button", { name: /Abandonar Partida/i });

    await act(async () => {
      abandonarBtn.click();
    });

    expect(Api.deleteData).toHaveBeenCalledWith(`abandonar_partida/${player.player_id}/123`, {});
    expect(mockSetScreen).toHaveBeenCalledWith("homepage");
  });

  it("cambia la pantalla cuando se cancela la partida ('partida_cancelada')", async () => {
    (Api.getData as any).mockResolvedValueOnce({
      game_id: 1,
      players: [
        { player_id: 1, name: "Pablo", avatar: "../assets/avatar/0.jpg" },
      ],
      max_players: 6,
      min_players: 2,
      host_id: 1
    });

    render(<Lobby setScreen={mockSetScreen} player={player} gameId={game_id} wsId={wsId}/>);

    // Encontrar el callback registrado con on("partida_cancelada")
    const handleCancelar = (on as any).mock.calls.find(
      (call: any[]) => call[0] === "partida_cancelada"
    )[1];

    // Simular el evento WebSocket
    await act(async () => {
      handleCancelar({});
    });

    await waitFor(() => {
      expect(mockSetScreen).toHaveBeenCalledWith("homepage");
    });
  });

})