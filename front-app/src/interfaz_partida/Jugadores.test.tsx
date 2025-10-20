import { render, screen, act, waitFor, fireEvent } from "@testing-library/react";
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
      handlers[event] = handlers[event].filter(h => h !== handler);
    }
  });
  return { connectWebSocket, on, off, __handlers: handlers };
});

// Importamos los mocks expuestos por la factory
import * as WS from "../services/Websocket";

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
  return <Jugadores {...props} players={players} setPlayers={setPlayers} />;
}

describe("Jugadores", () => {
  beforeEach(() => {
    const handlers = (WS as any).__handlers as Record<string, Function[]>;
    Object.keys(handlers).forEach(key => delete handlers[key]);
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
      />
    );

    // 6 slots (jugadores o vacíos)
    for (let i = 0; i < 6; i++) {
      expect(screen.getByTestId(`player-slot-${i}`)).toBeInTheDocument();
    }

    // 2 jugadores completos, 4 vacíos
    expect(screen.getAllByRole("img", { name: /Avatar de Alice|Avatar de Bob/ }).length).toBe(2);
    expect(screen.getAllByRole("img", { name: /Avatar de/ }).length).toBe(2);
    expect(screen.getAllByText((content, node) => {
      return node?.className === "jugador-nick" && (content === "Alice" || content === "Bob")
    }).length).toBe(2);
    expect(screen.getAllByText((content) => content === "Alice" || content === "Bob").length).toBeGreaterThanOrEqual(2);

    // Slots vacíos tienen la clase adecuada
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
      />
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
        secretos.forEach(s =>
          expect(s.getAttribute("src")).toBe("/cartas/5.png")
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
      />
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
      />
    );

    const aliceSlot = screen.getByTestId("player-slot-0");
    const bobSlot = screen.getByTestId("player-slot-1");

    expect(aliceSlot.className).toContain("jugador-turno");
    expect(bobSlot.className).not.toContain("jugador-turno");

    act(() => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["cambio_de_turno"].forEach(h => h({ game_id: "1", player_id: 2 }));
    });

    expect(screen.getByTestId("player-slot-1").className).toContain("jugador-turno");
    expect(screen.getByTestId("player-slot-0").className).not.toContain("jugador-turno");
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
      />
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
      />
    );

    // Al inicio, las cartas están ocultas
    const ocultas = screen.getAllByAltText("Carta Oculta");
    expect(ocultas.length).toBeGreaterThan(0);
    ocultas.forEach(img => expect(img).toHaveAttribute("src", "/cartas/5.png"));

    // Emitir evento 'revelar_secreto' para Alice
    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["revelar_secreto"].forEach(h => h(payload));
    });

    // Esperar que cambie la carta revelada
    await waitFor(() => {
      const img = document.getElementById("secreto_jugadores_101");
      expect(img).toBeTruthy();
      expect(img).toHaveAttribute("src", "/cartas/2.png");
      expect(img).toHaveAttribute("alt", "Carta 2");
    });
  });

  it("al recibir 'ocultar_secreto', vuelve a ocultar las cartas correctamente", async () => {
    // Iniciar con un secreto ya revelado
    const playersConRevelado: Player[] = [
      {
        player_id: 1,
        player_name: "Alice",
        player_avatar: "/cartas/alice.png",
        player_secrets: [
          { secret_id: 101, description: "2", revelado: true },
          { secret_id: 102, description: "3", revelado: false },
        ],
        player_cards: [{ card_id: 201, description: "2" }, { card_id: 202, description: "3" }],
      },
    ];

    function WrapperRevelado(props: any) {
      const [players, setPlayers] = useState(playersConRevelado);
      return <Jugadores {...props} players={players} setPlayers={setPlayers} />;
    }

    render(
      <WrapperRevelado
        myPlayerID={2}
        asesino={99}
        complice={2}
        primerTurno={2}
        mySecrets={[]}
      />
    );

    // Verificar que la carta está revelada
    const carta2 = screen.getByAltText("Carta 2");
    expect(carta2).toHaveAttribute("src", "/cartas/2.png");

    // Emitir evento 'ocultar_secreto'
    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: false,
    };

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["ocultar_secreto"].forEach(h => h(payload));
    });

    // Esperar que la carta vuelva a estar oculta (id usa secret_id)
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
      />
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
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["revelar_secreto"].forEach(h => h(payload));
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
        player_secrets: [
          { secret_id: 103, description: "4", revelado: true },
        ],
        player_cards: [{ card_id: 203, description: "4" }],
      },
    ];

    function WrapperRevelado(props: any) {
      const [players, setPlayers] = useState(playersConRevelado);
      return <Jugadores {...props} players={players} setPlayers={setPlayers} />;
    }

    render(
      <WrapperRevelado
        myPlayerID={1}
        asesino={99}
        complice={2}
        primerTurno={1}
        mySecrets={[]}
      />
    );

    // Emitir evento 'ocultar_secreto'
    const payload = {
      target_player_id: 2,
      secret_id: 103,
      secreto_revelado: false,
    };

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["ocultar_secreto"].forEach(h => h(payload));
    });

    // Verificar que aparece la notificación
    await waitFor(() => {
      expect(screen.getByText("Secreto Ocultado")).toBeInTheDocument();
      expect(screen.getByText(/Jugador:/)).toBeInTheDocument();
      // Buscar Bob específicamente dentro del popup
      const popup = document.querySelector(".notification-popup");
      const bobInPopup = popup?.querySelector("strong");
      expect(bobInPopup?.textContent).toBe("Bob");
    });

    // Verificar que la imagen del secreto está en la notificación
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
      />
    );

    // Emitir evento 'revelar_secreto'
    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["revelar_secreto"].forEach(h => h(payload));
    });

    // Verificar que existe el overlay
    await waitFor(() => {
      const overlay = document.querySelector(".notification-overlay");
      expect(overlay).toBeInTheDocument();
    });

    // Verificar que existe el botón de cerrar
    const closeButton = screen.getByRole("button", { name: "✕" });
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
      />
    );

    // Emitir evento 'revelar_secreto'
    const payload = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["revelar_secreto"].forEach(h => h(payload));
    });

    // Esperar que aparezca la notificación
    await waitFor(() => {
      expect(screen.getByText("Secreto Revelado")).toBeInTheDocument();
    });

    // Hacer click en el botón cerrar
    const closeButton = screen.getByRole("button", { name: "✕" });
    await act(async () => {
      closeButton.click();
    });

    // Verificar que la notificación desaparece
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
      />
    );

    // Emitir evento 'revelar_secreto'
    const payloadRevelar = {
      target_player_id: 1,
      secret_id: 101,
      secreto_revelado: true,
    };

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["revelar_secreto"].forEach(h => h(payloadRevelar));
    });

    // Verificar que tiene la clase de revelar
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
      />
    );
    // Slot 0 debe ser Bob (id 2) y Slot 1 Alice (id 1)
    const slot0 = screen.getByTestId("player-slot-0");
    const slot1 = screen.getByTestId("player-slot-1");
    expect(slot0.querySelector(".jugador-nick")?.textContent).toContain("Bob");
    expect(slot1.querySelector(".jugador-nick")?.textContent).toContain("Alice");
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
      />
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
      />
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
    expect(statuses.map(s => s.getAttribute("aria-label"))).toEqual([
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
      />
    );

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["set_creado"].forEach(h => h({
        player_id: 1,
        set_id: 555,
        set_cards: [
          { description: "14" },
          { description: "8" },
        ],
      }));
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
      />
    );

    await act(async () => {
      const handlers = (WS as any).__handlers as Record<string, Function[]>;
      handlers["revelar_secreto"].forEach(h => h({
        target_player_id: 1,
        secret_id: 101,
        secreto_revelado: true,
      }));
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
      />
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
      />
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
      />
    );
    // Inicialmente resalta al id 2 (Bob)
    expect(screen.getByTestId("player-slot-1").className).toContain("jugador-turno");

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
      />
    );

    expect(screen.getByTestId("player-slot-0").className).toContain("jugador-turno");
    expect(screen.getByTestId("player-slot-1").className).not.toContain("jugador-turno");
  });
})
