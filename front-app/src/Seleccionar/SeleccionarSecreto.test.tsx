import { render, screen, act, fireEvent, within, waitFor } from "@testing-library/react";
import { expect, describe, vi, it, beforeEach } from "vitest";
import SeleccionarSecreto from "./SeleccionarSecreto";
import { on, off } from "../services/Websocket";
import Api from "../services/Api";

vi.mock("../services/Websocket", () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

vi.mock("../services/Api", () => ({
  __esModule: true,
  default: {
    putData: vi.fn(),
  },
}));

describe("SeleccionarSecreto", () => {
  const players = [
    { player_id: 1, player_name: "Carlos", player_avatar: "/avatars/carlos.png" },
    { player_id: 2, player_name: "Ana", player_avatar: "/avatars/ana.png" },
    { player_id: 3, player_name: "Luis", player_avatar: "/avatars/luis.png" },
  ];

  const secretsMock = [
    { secret_id: 101, player_id: 2, description: "10", revealed: false },
    { secret_id: 102, player_id: 2, description: "11", revealed: true },
    { secret_id: 103, player_id: 3, description: "12", revealed: false },
  ];

  const mockedPutData = (Api as any).putData as ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // 🔹 Hercule Poirot / Miss Marple
  it("muestra secretos solo al jugador actor (Hercule Poirot) y envía el request correctamente", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    act(() => {
      handler({
        actor_player_id: 1,
        game_id: 55,
        set_id: 77,
        set_name: "Hercule Poirot",
        secrets: secretsMock,
      });
    });

    expect(await screen.findByText("Seleccionar Secreto")).toBeInTheDocument();

    const anaGroup = screen.getByText("Ana").closest(".grupoJugador")!;
    const elegirButton = within(anaGroup).getByText("Elegir");

    fireEvent.click(elegirButton);

    await waitFor(() => {
      expect(mockedPutData).toHaveBeenCalledWith("elegir_secreto_set", {
        player_id: 1,
        game_id: 55,
        set_id: 77,
        secret_id: 101,
      });
    });
  });

  // 🔹 Evento para otro jugador
  it("no muestra secretos si el evento es para otro jugador", () => {
    render(<SeleccionarSecreto myPlayerID={3} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    act(() => {
      handler({
        actor_player_id: 1,
        game_id: 55,
        set_id: 77,
        set_name: "Hercule Poirot",
        secrets: secretsMock,
      });
    });

    expect(screen.queryByText("Seleccionar Secreto")).not.toBeInTheDocument();
  });

  // 🔹 Parker Pyne
  it("muestra solo secretos revelados de otros jugadores para Parker Pyne", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    act(() => {
      handler({
        actor_player_id: 1,
        game_id: 60,
        set_id: 80,
        set_name: "Parker Pyne",
        secrets: secretsMock,
      });
    });

    expect(await screen.findByText("Seleccionar Secreto")).toBeInTheDocument();

    const anaGroup = screen.getByText("Ana").closest(".grupoJugador")!;
    const elegirButton = within(anaGroup).getByText("Elegir");

    fireEvent.click(elegirButton);

    await waitFor(() => {
      expect(mockedPutData).toHaveBeenCalledWith("elegir_secreto_set", {
        player_id: 1,
        game_id: 60,
        set_id: 80,
        secret_id: 102, // Ana revelado
      });
    });
  });

  // Otro set, target_player_id = myPlayerID
  it("muestra secretos no revelados del jugador objetivo si target_player_id coincide", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    // Creamos un secreto válido para Carlos (myPlayerID=1)
    const secretsForTarget = [
        { secret_id: 201, player_id: 1, description: "20", revealed: false },
        { secret_id: 202, player_id: 2, description: "21", revealed: false },
    ];

    act(() => {
        handler({
        target_player_id: 1,
        set_id: 90,
        game_id: 100,
        set_name: "Otro Set",
        secrets: secretsForTarget,
        });
    });

    expect(await screen.findByText("Seleccionar Secreto")).toBeInTheDocument();

    const carlosGroup = screen.getByText("Carlos").closest(".grupoJugador")!;
    const elegirButton = within(carlosGroup).getByText("Elegir");

    fireEvent.click(elegirButton);

    await waitFor(() => {
        expect(mockedPutData).toHaveBeenCalledWith("elegir_secreto_set", {
        player_id: 1,
        game_id: 100,
        set_id: 90,
        secret_id: 201, // secreto del jugador objetivo no revelado
        });
    });
  });

  it("muestra mensaje 'No hay secretos Revelados' si no hay secretos para seleccionar", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    // Todos los secretos están revelados o no son del target, así que no hay nada que mostrar
    const secretsEmpty = [
        { secret_id: 301, player_id: 2, description: "30", revealed: true },
        { secret_id: 302, player_id: 3, description: "31", revealed: true },
    ];

    act(() => {
        handler({
        target_player_id: 1,
        set_id: 200,
        game_id: 300,
        set_name: "Otro Set",
        secrets: secretsEmpty,
        });
    });

    // El modal sigue apareciendo
    expect(await screen.findByText("Seleccionar Secreto")).toBeInTheDocument();

    // Pero muestra el mensaje de que no hay secretos
    expect(screen.getByText("No hay secretos Revelados")).toBeInTheDocument();

    // Y el botón "Volver" funciona para cerrar
    const cerrarBtn = screen.getByText("Volver");
    fireEvent.click(cerrarBtn);

    // Ahora el modal debería desaparecer
    expect(screen.queryByText("Seleccionar Secreto")).not.toBeInTheDocument();
  });

  // Desmontaje
  it("desuscribe el evento al desmontar", () => {
    const { unmount } = render(<SeleccionarSecreto myPlayerID={1} players={players} />);
    unmount();
    expect(off).toHaveBeenCalledWith("elegir_secreto_set", expect.any(Function));
  });

  it("muestra solo secretos revelados de de todos los jugadores cuando llega un evento", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_evento")[1];

    act(() => {
      handler({
        actor_player_id: 1,
        game_id: 60,
        set_id: 80,
        event_card_id: 101,
        secrets: secretsMock,
      });
    });

    expect(await screen.findByText("Seleccionar Secreto")).toBeInTheDocument();

    const anaGroup = screen.getByText("Ana").closest(".grupoJugador")!;
    const elegirButton = within(anaGroup).getByText("Elegir");

    fireEvent.click(elegirButton);

    await waitFor(() => {
      expect(mockedPutData).toHaveBeenCalledWith("elegir_secreto_evento", {
        player_id: 1,
        game_id: 60,
        event_card_id: 101,
        secret_id: 102, // Ana revelado
      });
    });
  });

  // Mostrar espectador cuando otro jugador está eligiendo un secreto
  it("muestra el mensaje de espectador cuando otro jugador está eligiendo un secreto", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    act(() => {
      handler({
        actor_player_id: 2, // Ana está eligiendo
        game_id: 50,
        set_id: 10,
        set_name: "Hercule Poirot",
        secrets: secretsMock,
      });
    });

    // Verificar que se muestra la superposición de espectador
    expect(await screen.findByText("Ana está seleccionando un secreto...")).toBeInTheDocument();
    expect(screen.getByAltText("Ana")).toBeInTheDocument();
  });

  // Quitar mensaje de espectador cuando llega el evento que lo elimina
  it("quita el mensaje de espectador cuando llega el evento revelar_secreto", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    // Primero simulamos que Ana está eligiendo un secreto
    const handlerSet = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];
    act(() => {
      handlerSet({
        actor_player_id: 2,
        game_id: 50,
        set_id: 10,
        set_name: "Hercule Poirot",
        secrets: secretsMock,
      });
    });

    expect(await screen.findByText("Ana está seleccionando un secreto...")).toBeInTheDocument();

    // Ahora simulamos el evento para quitar la superposición
    const handlerQuitar = (on as any).mock.calls.find(([event]) => event === "revelar_secreto")[1];
    act(() => {
      handlerQuitar();
    });

    // Esperar a que desaparezca
    await waitFor(() => {
      expect(screen.queryByText("Ana está seleccionando un secreto...")).toBeNull();
    });
  });

  // Mostrar mensaje especial si llega evento de carta "And Then There Was One More"
  it("muestra mensaje 'Se jugo la carta And Then There Was One More' cuando eventSelect es true", async () => {
    render(<SeleccionarSecreto myPlayerID={1} players={players} />);

    const handler = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_set")[1];

    act(() => {
      handler({
        actor_player_id: 2,
        game_id: 50,
        set_id: 10,
        set_name: "Otro Set",
        secrets: secretsMock,
        target_player_id: 1,
      });
    });

    // Simulamos que es evento de carta especial
    const handlerEv = (on as any).mock.calls.find(([event]) => event === "elegir_secreto_evento")[1];
    act(() => {
      handlerEv({
        actor_player_id: 2,
        game_id: 50,
        set_id: 10,
        event_card_id: 999,
        secrets: secretsMock,
      });
    });

    expect(await screen.findByText("Se jugo la carta And Then There Was One More")).toBeInTheDocument();
  });

});
