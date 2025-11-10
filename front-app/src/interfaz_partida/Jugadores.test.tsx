import {
  render,
  screen,
  act,
  waitFor,
  fireEvent,
} from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useState } from "react";
import type { Player } from "./InterfazPartida";
import Jugadores from "./Jugadores";

// Mock del sistema de eventos WebSocket: definir mocks dentro de la factory (evita problemas de hoisting)
vi.mock("../services/Websocket", () => {
  const handlers: Record<string, Function[]> = {};
  const connectWebSocket = vi.fn();
  const on = (event: string, handler: Function) => {
    handlers[event] = handlers[event] || [];
    handlers[event].push(handler);
  };
  const off = vi.fn((event: string, handler: Function) => {
    if (handlers[event]) {
      handlers[event] = handlers[event].filter((h) => h !== handler);
    }
  });
  return { connectWebSocket, on, off, __handlers: handlers };
});

// Importamos los mocks expuestos por la factory
import * as WS from "../services/Websocket";

// Helper para emitir eventos del mock de WebSocket
const emitWS = (event: string, payload?: any) => {
  const H = (WS as any).__handlers as Record<string, Function[]>;
  (H?.[event] ?? []).forEach((fn) => fn(payload));
};

const mockPlayers: Player[] = [
  {
    player_id: 1,
    player_name: "Alice",
    player_avatar: "/cartas/alice.png",
    player_secrets: [
      { secret_id: 101, description: "2", revelado: false },
      { secret_id: 102, description: "3", revelado: false },
    ],
    player_cards: [
      { card_id: 201, description: "2" },
      { card_id: 202, description: "3" },
    ],
  },
  {
    player_id: 2,
    player_name: "Bob",
    player_avatar: "/cartas/bob.png",
    player_secrets: [
      { secret_id: 103, description: "4", revelado: false },
      { secret_id: 104, description: "5", revelado: false },
    ],
    player_cards: [
      { card_id: 203, description: "4" },
      { card_id: 204, description: "5" },
    ],
  },
];

function Wrapper(props: any) {
  const [players, setPlayers] = useState(mockPlayers);
  const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState({});
  return (
    <Jugadores
      {...props}
      players={players}
      setPlayers={setPlayers}
      detectiveSetsByPlayer={detectiveSetsByPlayer}
      setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
    />
  );
}

describe("Jugadores", () => {
  beforeEach(() => {
    const handlers = (WS as any).__handlers as Record<string, Function[]>;
    Object.keys(handlers).forEach((key) => delete handlers[key]);
    (WS.connectWebSocket as any).mockClear?.();
    (WS.off as any).mockClear?.();
  });

  it("renderiza exactamente 6 slots, completos y vacíos", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    for (let i = 0; i < 6; i++) {
      expect(screen.getByTestId(`player-slot-${i}`)).toBeInTheDocument();
    }

    expect(
      screen.getAllByRole("img", { name: /Avatar de Alice|Avatar de Bob/ })
        .length,
    ).toBe(2);

    for (let i = mockPlayers.length; i < 6; i++) {
      const slot = screen.getByTestId(`player-slot-${i}`);
      expect(slot.className).toContain("jugador-vacio");
    }
  });

  it("renderiza 2 cartas de secreto por jugador NO propio (mi slot no muestra ocultas)", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    // Para cada jugador distinto de mí, debe haber 2 imágenes de secreto oculto; para mi slot: 0
    mockPlayers.forEach((player, i) => {
      const slot = screen.getByTestId(`player-slot-${i}`);
      const secretos = slot.querySelectorAll("img.secreto_jugadores");
      if (player.player_id === 1) {
        expect(secretos.length).toBe(0);
      } else {
        expect(secretos.length).toBe(2);
        // Verifica que el src sea el esperado (carta oculta)
        secretos.forEach((s) =>
          expect(s.getAttribute("src")).toBe("/cartas/5.png"),
        );
      }
    });
  });

  it("el jugador con el turno actual tiene la clase jugador-turno", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    const aliceSlot = screen.getByTestId("player-slot-0");
    expect(aliceSlot.className).toContain("jugador-turno");

    const bobSlot = screen.getByTestId("player-slot-1");
    expect(bobSlot.className).not.toContain("jugador-turno");
  });

  it("al recibir el evento cambio_de_turno actualiza el turno visual", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    act(() => {
      emitWS("cambio_de_turno", { game_id: "1", player_id: 2 });
    });

    expect(screen.getByTestId("player-slot-1").className).toContain(
      "jugador-turno",
    );
    expect(screen.getByTestId("player-slot-0").className).not.toContain(
      "jugador-turno",
    );
  });

  it("si myPlayerID es asesino o complice, marca a ambos roles", () => {
    const players: Player[] = [
      {
        player_id: 1,
        player_name: "Alice",
        player_avatar: "/cartas/alice.png",
        player_secrets: [],
        player_cards: [],
      },
      {
        player_id: 2,
        player_name: "Eve",
        player_avatar: "/cartas/eve.png",
        player_secrets: [],
        player_cards: [],
      },
      {
        player_id: 3,
        player_name: "Bob",
        player_avatar: "/cartas/bob.png",
        player_secrets: [],
        player_cards: [],
      },
    ];

    render(
      <Jugadores
        players={players}
        setPlayers={vi.fn()}
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    const eveSlot = screen.getByTestId("player-slot-1");
    const bobSlot = screen.getByTestId("player-slot-2");

    expect(eveSlot.className).toContain("jugador_asesino_complice");
    expect(bobSlot.className).toContain("jugador_asesino_complice");

    const aliceSlot = screen.getByTestId("player-slot-0");
    expect(aliceSlot.className).not.toContain("jugador_asesino_complice");
  });

  it("al recibir 'revelar_secreto', muestra las cartas reveladas correctamente", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      emitWS("revelar_secreto", payload);
    });

    await waitFor(() => {
      const img = document.getElementById("secreto_jugadores_101");
      expect(img).toBeTruthy();
      expect(img).toHaveAttribute("src", "/cartas/2.png");
      expect(img).toHaveAttribute("alt", "Carta 2");
    });
  });

  it("muestra la notificación popup al revelar un secreto", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    expect(screen.queryByText("Secreto Revelado")).not.toBeInTheDocument();

    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      emitWS("revelar_secreto", payload);
    });

    await waitFor(() => {
      expect(screen.getByText("Secreto Revelado")).toBeInTheDocument();
      expect(screen.getByText(/Jugador:/)).toBeInTheDocument();
      const popup = document.querySelector(".notification-popup");
      const aliceInPopup = popup?.querySelector("strong");
      expect(aliceInPopup?.textContent).toBe("Alice");
    });

    const notificationImg = screen.getByAltText("2");
    expect(notificationImg).toHaveAttribute("src", "/cartas/2.png");
    expect(notificationImg.className).toContain("notification-popup-img");
  });

  it("al recibir 'ocultar_secreto', vuelve a ocultar las cartas correctamente", async () => {
    const playersConRevelado: Player[] = [
      {
        player_id: 1,
        player_name: "Alice",
        player_avatar: "/cartas/alice.png",
        player_secrets: [
          { secret_id: 101, description: "2", revelado: true },
          { secret_id: 102, description: "3", revelado: false },
        ],
        player_cards: [
          { card_id: 201, description: "2" },
          { card_id: 202, description: "3" },
        ],
      },
    ];

    function WrapperRevelado(props: any) {
      const [players, setPlayers] = useState(playersConRevelado);
      const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState({});
      return (
        <Jugadores
          {...props}
          players={players}
          setPlayers={setPlayers}
          detectiveSetsByPlayer={detectiveSetsByPlayer}
          setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
        />
      );
    }

    render(
      <WrapperRevelado
        myPlayerID={2}
        asesino={99}
        complice={2}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    const carta2 = screen.getByAltText("Carta 2");
    expect(carta2).toHaveAttribute("src", "/cartas/2.png");

    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: false,
    };

    await act(async () => {
      emitWS("ocultar_secreto", payload);
    });

    await waitFor(() => {
      const cartaOculta = document.getElementById("secreto_jugadores_101");
      expect(cartaOculta).toHaveAttribute("src", "/cartas/5.png");
      expect(cartaOculta).toHaveAttribute("alt", "Carta Oculta");
    });
  });

  it("muestra la notificación popup al revelar un secreto", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    // Verificar que no hay notificación al inicio
    expect(screen.queryByText("Secreto Revelado")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "2" })).not.toBeInTheDocument();

    // Emitir evento 'revelar_secreto'
    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      emitWS("revelar_secreto", payload);
    });

    // Verificar que aparece la notificación
    await waitFor(() => {
      expect(screen.getByText("Secreto Revelado")).toBeInTheDocument();
      expect(screen.getByText(/Jugador:/)).toBeInTheDocument();
      // Buscar Alice específicamente dentro del popup
      const popup = document.querySelector(".notification-popup");
      const aliceInPopup = popup?.querySelector("strong");
      expect(aliceInPopup?.textContent).toBe("Alice");
    });

    // Verificar que la imagen del secreto está en la notificación
    const notificationImg = screen.getByAltText("2");
    expect(notificationImg).toHaveAttribute("src", "/cartas/2.png");
    expect(notificationImg.className).toContain("notification-popup-img");
  });

  it("muestra la notificación popup al ocultar un secreto", async () => {
    const playersConRevelado: Player[] = [
      {
        player_id: 2,
        player_name: "Bob",
        player_avatar: "/cartas/bob.png",
        player_secrets: [{ secret_id: 103, description: "4", revelado: true }],
        player_cards: [{ card_id: 203, description: "4" }],
      },
    ];

    function WrapperRevelado(props: any) {
      const [players, setPlayers] = useState(playersConRevelado);
      const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState({});
      return (
        <Jugadores
          {...props}
          players={players}
          setPlayers={setPlayers}
          detectiveSetsByPlayer={detectiveSetsByPlayer}
          setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
        />
      );
    }

    render(
      <WrapperRevelado
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    const payload = {
      target_player_id: 2,
      secret_id: 103,
      secreto_revelado: false,
    };

    await act(async () => {
      emitWS("ocultar_secreto", payload);
    });

    await waitFor(() => {
      expect(screen.getByText("Secreto Ocultado")).toBeInTheDocument();
      expect(screen.getByText(/Jugador:/)).toBeInTheDocument();
      const popup = document.querySelector(".notification-popup");
      const bobInPopup = popup?.querySelector("strong");
      expect(bobInPopup?.textContent).toBe("Bob");
    });

    const notificationImg = screen.getByAltText("4");
    expect(notificationImg).toHaveAttribute("src", "/cartas/4.png");
    expect(notificationImg.className).toContain("notification-popup-img");
  });

  it("la notificación tiene overlay y botón de cerrar", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      emitWS("revelar_secreto", payload);
    });

    await waitFor(() => {
      const overlay = document.querySelector(".notification-overlay");
      expect(overlay).toBeInTheDocument();
    });

    const closeButton = screen.getByRole("button", { name: "Cerrar" });
    expect(closeButton).toBeInTheDocument();
    expect(closeButton.className).toContain("notification-close-btn");
  });

  it("la notificación se cierra al hacer click en el botón cerrar", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      emitWS("revelar_secreto", payload);
    });

    await waitFor(() => {
      expect(screen.getByText("Secreto Revelado")).toBeInTheDocument();
    });

    const closeButton = screen.getByRole("button", { name: "Cerrar" });
    await act(async () => {
      closeButton.click();
    });

    await waitFor(() => {
      expect(screen.queryByText("Secreto Revelado")).not.toBeInTheDocument();
    });
  });

  it("la notificación tiene los estilos correctos según el tipo (revelar/ocultar)", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    const payloadRevelar = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      emitWS("revelar_secreto", payloadRevelar);
    });

    await waitFor(() => {
      const popup = document.querySelector(".notification-popup-revelar");
      expect(popup).toBeInTheDocument();
    });
  });

  it("ordena los slots según el prop turnos", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        turnos={[2, 1]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );
    // Slot 0 debe ser Bob (id 2) y Slot 1 Alice (id 1)
    const slot0 = screen.getByTestId("player-slot-0");
    const slot1 = screen.getByTestId("player-slot-1");
    expect(slot0.querySelector(".jugador-nick")?.textContent).toContain("Bob");
    expect(slot1.querySelector(".jugador-nick")?.textContent).toContain(
      "Alice",
    );
  });

  it("muestra la etiqueta (YOU) y clase 'jugador-yo' en mi slot", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );
    const mySlot = screen.getByTestId("player-slot-0");
    expect(mySlot.className).toContain("jugador-yo");
    expect(screen.getByText("(YOU)")).toBeInTheDocument();
  });

  it("renderiza mis secretos con overlay de estado (revelado/oculto)", () => {
    const mySecrets = [
      { secret_id: 501, description: "3", revelado: true },
      { secret_id: 502, description: "4", revelado: false },
    ];
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={mySecrets as any}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );
    const ownCards = screen.getAllByRole("img", { name: /Secreto/ });
    // Deben existir ambas imágenes
    expect(ownCards.length).toBe(2);
    // La primera está revelada (3)
    expect(ownCards[0]).toHaveAttribute("src", "/cartas/3.png");
    expect(ownCards[0].className).toContain("carta_secreto");
    expect(ownCards[0].className).toContain("asesino_complice");
    // La segunda está oculta (4) pero muestra la carta 4 (no hay back para mis secretos)
    expect(ownCards[1]).toHaveAttribute("src", "/cartas/4.png");
    expect(ownCards[1].className).toContain("asesino_complice");

    // Overlays
    const statuses = screen.getAllByLabelText(/Secreto/);
    expect(statuses.map((s) => s.getAttribute("aria-label"))).toEqual([
      "Secreto revelado",
      "Secreto oculto",
    ]);
  });

  it("maneja set_creado mostrando la carta de portada (excluye '14') y fallback al error", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () => {
      emitWS("set_creado", {
        player_id: 1,
        set_id: 555,
        set_cards: [{ description: "14" }, { description: "8" }],
      });
    });

    // Debe aparecer la imagen de portada '8'
    const cover = await screen.findByAltText("Set 555 - 8");
    expect(cover).toHaveAttribute("src", "/cartas/8.png");

    // Simular error de carga y verificar fallback
    fireEvent.error(cover);
    expect(cover).toHaveAttribute("src", "/cartas/back.png");
  });

  it("cierra la notificación automáticamente tras 4s", async () => {
    vi.useFakeTimers();
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    await act(async () => {
      emitWS("revelar_secreto", {
        target_player_id: 1,
        secret_id: 101,
        secreto_revelado: true,
      });
    });

    // Aparece la notificación (sincrónico tras act)
    expect(screen.getByText("Secreto Revelado")).toBeInTheDocument();

    // Ejecutar temporizador de 4s
    act(() => {
      vi.advanceTimersByTime(4000);
    });

    // Verificar que desaparece sin esperar más
    expect(screen.queryByText("Secreto Revelado")).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it("fallback a back de secreto cuando hay error de carga en otra persona", () => {
    const playersError: Player[] = [
      {
        player_id: 2,
        player_name: "Bob",
        player_avatar: "/cartas/bob.png",
        player_secrets: [
          { secret_id: 301, description: "999", revelado: true },
        ],
        player_cards: [],
      },
    ];

    render(
      <Jugadores
        players={playersError}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    const img = screen.getByAltText("Carta 999") as HTMLImageElement;
    // Disparar error
    fireEvent.error(img);
    expect(img).toHaveAttribute("src", "/cartas/5.png");
  });

  it("conecta el WebSocket al montar", () => {
    render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );
    expect(WS.connectWebSocket).toHaveBeenCalledTimes(1);
  });

  it("si cambia 'turnos', resalta el primer id de la lista", () => {
    const { rerender } = render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={2}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );
    // Inicialmente resalta al id 2 (Bob)
    expect(screen.getByTestId("player-slot-1").className).toContain(
      "jugador-turno",
    );

    // Ahora cambia turnos a [1,2] => resalta Alice
    rerender(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={2}
        mySecrets={[]}
        turnos={[1, 2]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    expect(screen.getByTestId("player-slot-0").className).toContain(
      "jugador-turno",
    );
    expect(screen.getByTestId("player-slot-1").className).not.toContain(
      "jugador-turno",
    );
  });

  it("actualiza secretos con robar_secreto_evento (players y mySecrets)", async () => {
    // Estado inicial: Alice tiene 101 y 102; Bob tiene 103; yo soy Alice (id 1)
    const initialPlayers: Player[] = [
      {
        player_id: 1,
        player_name: "Alice",
        player_avatar: "/cartas/a.png",
        player_secrets: [
          { secret_id: 101, description: "2", revelado: false },
          { secret_id: 102, description: "3", revelado: true },
        ],
        player_cards: [],
      },
      {
        player_id: 2,
        player_name: "Bob",
        player_avatar: "/cartas/b.png",
        player_secrets: [{ secret_id: 103, description: "4", revelado: false }],
        player_cards: [],
      },
    ];

    function W(props: any) {
      const [players, setPlayers] = useState(initialPlayers);
      const [mySecrets, setMySecrets] = useState<any>([
        { secret_id: 101, description: "2", revelado: false },
        { secret_id: 102, description: "3", revelado: true },
      ] as any);
      const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState({});
      return (
        <Jugadores
          {...props}
          players={players}
          setPlayers={setPlayers}
          myPlayerID={1}
          asesino={99}
          complice={2}
          primerTurno={1}
          mySecrets={mySecrets as any}
          setMySecrets={setMySecrets as any}
          detectiveSetsByPlayer={detectiveSetsByPlayer}
          setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
        />
      );
    }

    render(<W />);

    // Evento del backend reasigna: Alice queda solo con 101 revelado, Bob con 102 revelado
    const evPayload = {
      secrets: [
        { player_id: 1, secret_id: 101, revealed: true },
        { player_id: 2, secret_id: 102, revealed: true },
        // Un secreto inexistente (104) para cubrir fallback de descripción
        { player_id: 2, secret_id: 104, revealed: false },
      ],
    };

    await act(async () => emitWS("robar_secreto_evento", evPayload));

    // Alice (mi slot) debe mostrar 101 revelado y no 102
    await waitFor(() => {
      const myArea = screen.getByTestId("player-slot-0");
      // Secreto 3 ya no debe estar en mi área
      expect(myArea.querySelector("img[alt='Secreto 3']")).toBeNull();
      // 101 revelado
      const img101 = myArea.querySelector(
        "img[alt='Secreto 2']",
      ) as HTMLImageElement;
      expect(img101).toBeTruthy();
      expect(img101.src).toContain("/cartas/2.png");
    });

    // Bob (slot 1) debe mostrar 102 revelado y 104 (fallback src 5.png si description vacía)
    const bobSlot = screen.getByTestId("player-slot-1");
    const img102 = bobSlot.querySelector(
      "img[alt='Carta 3']",
    ) as HTMLImageElement;
    expect(img102).toBeTruthy();
    expect(img102.src).toContain("/cartas/3.png");
    // 104 sin description previa => alt Carta Oculta y back 5.png
    const secret104 = bobSlot.querySelector(
      "#secreto_jugadores_104",
    ) as HTMLImageElement;
    expect(secret104).toBeTruthy();
    expect(secret104.alt).toBe("Carta Oculta");
    expect(secret104.src).toContain("/cartas/5.png");
  });

  it("mueve un secreto con robar_secreto (actualiza players, notifica y mySecrets)", async () => {
    // Bob tiene 301:"7" y yo (Alice id 1) no lo tengo
    const initialPlayers: Player[] = [
      {
        player_id: 1,
        player_name: "Alice",
        player_avatar: "/cartas/a.png",
        player_secrets: [],
        player_cards: [],
      },
      {
        player_id: 2,
        player_name: "Bob",
        player_avatar: "/cartas/b.png",
        player_secrets: [{ secret_id: 301, description: "7", revelado: false }],
        player_cards: [],
      },
    ];

    function W(props: any) {
      const [players, setPlayers] = useState(initialPlayers);
      const [mySecrets, setMySecrets] = useState<any>([] as any);
      const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState({});
      return (
        <Jugadores
          {...props}
          players={players}
          setPlayers={setPlayers}
          myPlayerID={1}
          asesino={99}
          complice={2}
          primerTurno={1}
          mySecrets={mySecrets as any}
          setMySecrets={setMySecrets as any}
          detectiveSetsByPlayer={detectiveSetsByPlayer}
          setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
        />
      );
    }

    render(<W />);

    const payload = {
      from_player_id: 2,
      to_player_id: 1,
      secret_id: 301,
      secreto_revelado: true,
    };
    await act(async () => emitWS("robar_secreto", payload));

    // Debe desaparecer del slot de Bob y aparecer en mi área revelado
    const bobSlot = screen.getByTestId("player-slot-1");
    expect(bobSlot.querySelector("#secreto_jugadores_301")).toBeNull();

    const myArea = screen.getByTestId("player-slot-0");
    const myImg = myArea.querySelector(
      "img[alt='Secreto 7']",
    ) as HTMLImageElement;
    expect(myImg).toBeTruthy();
    expect(myImg.src).toContain("/cartas/7.png");

    // Notificación para el receptor (Alice)
    await waitFor(() => {
      expect(screen.getByText("Secreto Revelado")).toBeInTheDocument();
      const popup = document.querySelector(".notification-popup");
      const name = popup?.querySelector("strong")?.textContent;
      expect(name).toBe("Alice");
    });
  });

  it("cierra la notificación al clickear en el overlay", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={2}
        complice={3}
        primerTurno={2}
        mySecrets={[]}
      />,
    );

    await act(async () =>
      emitWS("revelar_secreto", {
        target_player_id: 1,
        secret_id: 101,
        secreto_revelado: true,
      }),
    );

    const overlay = await screen
      .findByRole("presentation", {}, { timeout: 1000 })
      .catch(() => document.querySelector(".notification-overlay"));
    const ov =
      (overlay as HTMLElement) ||
      (document.querySelector(".notification-overlay") as HTMLElement);
    expect(ov).toBeTruthy();
    // Click overlay
    await act(async () => {
      ov.click();
    });

    await waitFor(() => {
      expect(screen.queryByText("Secreto Revelado")).not.toBeInTheDocument();
    });
  });

  it("desregistra listeners de WS al desmontar", () => {
    const { unmount } = render(
      <Jugadores
        players={mockPlayers}
        setPlayers={vi.fn()}
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
        detectiveSetsByPlayer={{}}
        setDetectiveSetsByPlayer={vi.fn()}
      />,
    );

    unmount();
    const offCalls = (WS.off as any).mock.calls as any[];
    const events = offCalls.map((c) => c[0]);
    expect(events).toEqual(
      expect.arrayContaining([
        "cambio_de_turno",
        "set_creado",
        "revelar_secreto",
        "ocultar_secreto",
        "robar_secreto_evento",
        "robar_secreto",
      ]),
    );
  });

  it("actualiza un set existente (mismo set_id) en lugar de duplicar", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () =>
      emitWS("set_creado", {
        player_id: 1,
        set_id: 777,
        set_cards: [{ description: "7" }],
      }),
    );

    const first = await screen.findByAltText("Set 777 - 7");
    expect(first).toBeInTheDocument();

    await act(async () =>
      emitWS("set_creado", {
        player_id: 1,
        set_id: 777,
        set_cards: [{ description: "9" }],
      }),
    );

    // Debe actualizar a 9 y no duplicar
    expect(screen.queryByAltText("Set 777 - 7")).not.toBeInTheDocument();
    expect(await screen.findByAltText("Set 777 - 9")).toBeInTheDocument();
  });

  it("no muestra portada cuando el set tiene solo '14' (excluida)", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () =>
      emitWS("set_creado", {
        player_id: 1,
        set_id: 888,
        set_cards: [{ description: "14" }],
      }),
    );

    // No debe haber imagen con alt que contenga 888
    const imgs = Array.from(document.querySelectorAll("img")).filter((img) =>
      img.getAttribute("alt")?.includes("Set 888"),
    );
    expect(imgs.length).toBe(0);
  });

  it("sincroniza mis secretos al revelar/ocultar cuando el target soy yo", async () => {
    const mySecrets = [{ secret_id: 601, description: "10", revelado: false }];
    function W(props: any) {
      const [players, setPlayers] = useState(mockPlayers);
      const [mine, setMine] = useState<any>(mySecrets as any);
      const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState({});
      return (
        <Jugadores
          {...props}
          players={players}
          setPlayers={setPlayers}
          myPlayerID={1}
          asesino={99}
          complice={2}
          primerTurno={1}
          mySecrets={mine as any}
          setMySecrets={setMine as any}
          detectiveSetsByPlayer={detectiveSetsByPlayer}
          setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
        />
      );
    }

    render(<W />);

    // Revelar
    await act(async () =>
      emitWS("revelar_secreto", {
        target_player_id: 1,
        secret_id: 601,
        secreto_revelado: true,
      }),
    );

    let img = screen.getByAltText("Secreto 10");
    expect(img).toHaveClass("carta_secreto");
    // Ocultar
    await act(async () =>
      emitWS("ocultar_secreto", {
        target_player_id: 1,
        secret_id: 601,
        secreto_revelado: false,
      }),
    );

    img = screen.getByAltText("Secreto 10");
    // sigue existiendo pero el overlay cambia a oculto
    const status = img.parentElement?.querySelector(".secret-status.oculto");
    expect(status).toBeTruthy();
  });
});

describe("Timer functionality", () => {
  it("muestra la barra de timer solo en el jugador con turno actual cuando remainingSeconds > 0", async () => {
    render(
      <Wrapper
        myPlayerID={2}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Emitir timer_update para el jugador 1 (Alice)
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 45,
        event_active: null,
        waiting_event: false,
      });
    });

    // Verificar que la barra aparece en el slot de Alice (player-slot-0)
    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerBar = aliceSlot.querySelector(".timer-bar-container");
      expect(timerBar).toBeInTheDocument();
    });

    // Verificar que NO aparece en otros slots
    const bobSlot = screen.getByTestId("player-slot-1");
    expect(
      bobSlot.querySelector(".timer-bar-container"),
    ).not.toBeInTheDocument();
  });

  it("NO muestra la barra de timer cuando remainingSeconds es 0", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 0,
        event_active: null,
        waiting_event: false,
      });
    });

    const aliceSlot = screen.getByTestId("player-slot-0");
    const timerBar = aliceSlot.querySelector(".timer-bar-container");
    expect(timerBar).not.toBeInTheDocument();
  });

  it("actualiza el porcentaje de la barra según remaining/total seconds", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // 30 de 60 segundos = 50%
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 30,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerFill = aliceSlot.querySelector(
        ".timer-bar-fill",
      ) as HTMLElement;
      expect(timerFill).toBeInTheDocument();
      expect(timerFill.style.width).toBe("50%");
    });

    // Actualizar a 15 de 60 segundos = 25%
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 15,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerFill = aliceSlot.querySelector(
        ".timer-bar-fill",
      ) as HTMLElement;
      expect(timerFill.style.width).toBe("25%");
    });
  });

  it("aplica la clase timer-normal cuando remaining > 30 segundos", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 45,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerBar = aliceSlot.querySelector(".timer-bar-container");
      expect(timerBar).toHaveClass("timer-normal");
    });
  });

  it("aplica la clase timer-warning cuando 10 < remaining <= 30 segundos", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 20,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerBar = aliceSlot.querySelector(".timer-bar-container");
      expect(timerBar).toHaveClass("timer-warning");
    });
  });

  it("aplica la clase timer-critical cuando remaining <= 10 segundos", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 5,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerBar = aliceSlot.querySelector(".timer-bar-container");
      expect(timerBar).toHaveClass("timer-critical");
    });
  });

  it("muestra notificación de tiempo agotado SOLO al jugador con el turno", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Primero establecer un tiempo > 0 para que el efecto detecte el cambio
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 5,
        event_active: null,
        waiting_event: false,
      });
    });

    // Luego cambiar a 0
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 0,
        event_active: null,
        waiting_event: false,
      });
    });

    // Debe aparecer la notificación de tiempo agotado
    await waitFor(() => {
      expect(screen.getByText("¡Tiempo Agotado!")).toBeInTheDocument();
      expect(screen.getByText("Perdiste tu turno.")).toBeInTheDocument();
    });
  });

  it("NO muestra notificación de tiempo agotado si NO es mi turno", async () => {
    // Yo soy Bob (id 2) pero el turno es de Alice (id 1)
    render(
      <Wrapper
        myPlayerID={2}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Establecer tiempo > 0 para Alice
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 5,
        event_active: null,
        waiting_event: false,
      });
    });

    // Cambiar a 0 para Alice
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 0,
        event_active: null,
        waiting_event: false,
      });
    });

    // NO debe aparecer la notificación porque no es mi turno
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.queryByText("¡Tiempo Agotado!")).not.toBeInTheDocument();
  });

  it("resetea el timer al cambiar de turno", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Timer inicial para Alice
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 30,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      expect(
        aliceSlot.querySelector(".timer-bar-container"),
      ).toBeInTheDocument();
    });

    // Cambiar turno a Bob
    await act(async () => {
      emitWS("cambio_de_turno", {
        game_id: "1",
        player_id: 2,
      });
    });

    // El timer debe resetearse (remaining = 0, no visible)
    const aliceSlot = screen.getByTestId("player-slot-0");
    expect(
      aliceSlot.querySelector(".timer-bar-container"),
    ).not.toBeInTheDocument();
  });

  it("muestra la barra del timer en el jugador correcto cuando cambia el turno", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Timer inicial para Alice
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 45,
        event_active: null,
        waiting_event: false,
      });
    });

    // Verificar barra en Alice
    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      expect(
        aliceSlot.querySelector(".timer-bar-container"),
      ).toBeInTheDocument();
    });

    const bobSlot = screen.getByTestId("player-slot-1");
    expect(
      bobSlot.querySelector(".timer-bar-container"),
    ).not.toBeInTheDocument();

    // Cambiar turno a Bob
    await act(async () => {
      emitWS("cambio_de_turno", {
        game_id: "1",
        player_id: 2,
      });
    });

    // Timer para Bob
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 2,
        total_seconds: 60,
        remaining_seconds: 50,
        event_active: null,
        waiting_event: false,
      });
    });

    // Verificar barra en Bob y no en Alice
    await waitFor(() => {
      const aliceSlot2 = screen.getByTestId("player-slot-0");
      const bobSlot2 = screen.getByTestId("player-slot-1");

      expect(
        aliceSlot2.querySelector(".timer-bar-container"),
      ).not.toBeInTheDocument();
      expect(
        bobSlot2.querySelector(".timer-bar-container"),
      ).toBeInTheDocument();
    });
  });

  it("todos los jugadores ven el mismo timer del jugador con turno", async () => {
    // Renderizar como Bob (id 2), pero el turno es de Alice (id 1)
    render(
      <Wrapper
        myPlayerID={2}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Timer para Alice
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 30,
        event_active: null,
        waiting_event: false,
      });
    });

    // Como Bob, debo ver la barra en el slot de Alice
    await waitFor(() => {
      const aliceSlot = screen.getByTestId("player-slot-0");
      const timerBar = aliceSlot.querySelector(".timer-bar-container");
      expect(timerBar).toBeInTheDocument();

      const timerFill = aliceSlot.querySelector(
        ".timer-bar-fill",
      ) as HTMLElement;
      expect(timerFill.style.width).toBe("50%");
    });

    // No debo ver notificación porque no es mi turno
    expect(screen.queryByText("¡Tiempo Agotado!")).not.toBeInTheDocument();
  });

  it("la notificación de tiempo agotado tiene el estilo correcto (tipo info)", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Establecer tiempo > 0
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 3,
        event_active: null,
        waiting_event: false,
      });
    });

    // Cambiar a 0
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 0,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      const popup = document.querySelector(".notification-popup-info");
      expect(popup).toBeInTheDocument();
      expect(screen.getByText("¡Tiempo Agotado!")).toBeInTheDocument();
    });
  });

  it("cierra la notificación de tiempo agotado con el botón cerrar", async () => {
    render(
      <Wrapper
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />,
    );

    // Establecer tiempo > 0
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 2,
        event_active: null,
        waiting_event: false,
      });
    });

    // Cambiar a 0
    await act(async () => {
      emitWS("timer_update", {
        game_id: 1,
        current_turn_player_id: 1,
        total_seconds: 60,
        remaining_seconds: 0,
        event_active: null,
        waiting_event: false,
      });
    });

    await waitFor(() => {
      expect(screen.getByText("¡Tiempo Agotado!")).toBeInTheDocument();
    });

    const closeButton = screen.getByRole("button", { name: "Cerrar" });
    await act(async () => {
      closeButton.click();
    });

    await waitFor(() => {
      expect(screen.queryByText("¡Tiempo Agotado!")).not.toBeInTheDocument();
    });
  });
});
