import { render, screen, fireEvent, act } from "@testing-library/react";
import SeleccionarSet from "./SeleccionarSet";
import { vi, describe, it, beforeEach, expect } from "vitest";
import * as Websocket from "../services/Websocket";
import * as Api from "../services/Api";
import NotSoFast from "../NotSoFastComponent/NotSoFast";

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

// --- Mock de los módulos externos ---
vi.mock("../services/Websocket", () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

vi.mock("../services/Api", () => ({
  default: {
    putData: vi.fn(),
  },
}));

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

describe("SeleccionarSet", () => {
  const mockSetDescarteCompleto = vi.fn();
  const mockPlayers = [
    { player_id: 1, player_name: "Jugador 1", player_avatar: "avatar1.png" },
    { player_id: 2, player_name: "Jugador 2", player_avatar: "avatar2.png" },
  ];

  const mockedWebsocket = vi.mocked(Websocket, true);
  const mockedApi = Api.default;
  const mockMyCards = []

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra mensaje y botón cuando no hay sets", async () => {
    render(
      <SeleccionarSet
        myPlayerID={1}
        players={mockPlayers}
        setDescarteCompleto={mockSetDescarteCompleto}
        myCards={mockMyCards}
      />
    );

    // ✅ Obtenemos el callback recién después de renderizar
    const handleElegirSet = mockedWebsocket.on.mock.calls[0][1];

    // Simulamos que llega un evento sin sets
    await act(async () => {
      handleElegirSet({
        actor_player_id: 1,
        sets: [],
        game_id: 99,
        card_id: 123,
        event_type: "another_victim",
      });
    });

    // Verificamos el mensaje y el botón
    expect(await screen.findByText(/No se bajaron sets/i)).toBeInTheDocument();

    const volverBtn = screen.getByRole("button", { name: /Volver/i });
    fireEvent.click(volverBtn);

    expect(mockSetDescarteCompleto).toHaveBeenCalledWith(true);
  });

  it("muestra los sets y permite elegir uno", async () => {
    const sets = [
      {
        set_id: 10,
        owner_player_id: 2,
        cards: [
          { card_id: 100, description: "Carta1" },
          { card_id: 101, description: "Carta2" },
        ],
      },
    ];

    render(
      <SeleccionarSet
        myPlayerID={1}
        players={mockPlayers}
        setDescarteCompleto={mockSetDescarteCompleto}
        myCards={mockMyCards}
      />
    );

    // ✅ Obtenemos el callback después del render
    const handleElegirSet = mockedWebsocket.on.mock.calls[0][1];

    await act(async () => {
      handleElegirSet({
        actor_player_id: 1,
        sets,
        game_id: 99,
        card_id: 123,
        event_type: "Another Victim",
      });
    });

    // Se renderiza correctamente el modal
    expect(await screen.findByText("Seleccionar Set")).toBeInTheDocument();
    expect(screen.getByAltText("Carta1")).toBeInTheDocument();
    expect(screen.getByAltText("Carta2")).toBeInTheDocument();

    // Hacemos click en "Elegir este set"
    const elegirBtn = screen.getByRole("button", { name: /Elegir este set/i });
    await act(async () => {
      fireEvent.click(elegirBtn);
    });

    // Verificamos que Api.putData fue llamado correctamente
    expect(mockedApi.putData).toHaveBeenCalledTimes(1);
    expect(mockedApi.putData).toHaveBeenCalledWith(
      "elegir_set_evento",
      expect.objectContaining({
        player_id: 1,
        game_id: 99,
        set_id: 10,
        event_type: "Another Victim",
        card_id: 123,
      })
    );

    expect(mockSetDescarteCompleto).toHaveBeenCalledWith(true);
  });

  // Muestra superposición de espectador cuando otro jugador está eligiendo un set
  it("muestra el mensaje de espectador cuando otro jugador está eligiendo un set", async () => {
    render(
      <SeleccionarSet
        myPlayerID={1}
        players={mockPlayers}
        setDescarteCompleto={mockSetDescarteCompleto}
        myCards={mockMyCards}
      />
    );

    const handleElegirSet = mockedWebsocket.on.mock.calls[0][1];

    await act(async () => {
      handleElegirSet({
        actor_player_id: 2, // Otro jugador
        sets: [
          {
            set_id: 10,
            owner_player_id: 2,
            cards: [{ card_id: 100, description: "Carta1" }],
          },
        ],
        game_id: 99,
        card_id: 123,
        event_type: "Another Victim",
      });
    });

    expect(await screen.findByText(/Jugador 2 está seleccionando un Set/i)).toBeInTheDocument();
    expect(screen.getByAltText("Jugador 2")).toBeInTheDocument();
    expect(screen.getByText(/Se jugo Another Victim/i)).toBeInTheDocument();
  });

  // Quita superposición de espectador al recibir evento de otro tipo
  it("quita la superposición de espectador al recibir evento elegir_jugador_set o elegir_secreto_set", async () => {
    render(
      <SeleccionarSet
        myPlayerID={1}
        players={mockPlayers}
        setDescarteCompleto={mockSetDescarteCompleto}
        myCards={mockMyCards}
      />
    );

    const handleElegirSet = mockedWebsocket.on.mock.calls[0][1];

    // Primero Ana está eligiendo
    await act(async () => {
      handleElegirSet({
        actor_player_id: 2,
        sets: [
          {
            set_id: 10,
            owner_player_id: 2,
            cards: [{ card_id: 100, description: "Carta1" }],
          },
        ],
        game_id: 99,
        card_id: 123,
        event_type: "Another Victim",
      });
    });

    expect(screen.getByText(/Jugador 2 está seleccionando un Set/i)).toBeInTheDocument();

    // Simular evento para quitar
    const handleQuitar = mockedWebsocket.on.mock.calls.find(
      ([event]) => event === "elegir_jugador_set"
    )?.[1] as undefined | ((payload?: any) => void);

    await act(async () => {
      handleQuitar?.({});
    });

    // La superposición debería desaparecer
    expect(screen.queryByText(/Jugador 2 está seleccionando un Set/i)).toBeNull();
  });

});
