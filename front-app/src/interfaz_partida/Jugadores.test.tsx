import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import React, { useState } from "react";
import type { Player } from "./InterfazPartida";
import Jugadores from "./Jugadores";

// Mock del sistema de eventos WebSocket
const handlers: Record<string, Function[]> = {};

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

const mockPlayers: Player[] = [
  {
    player_id: 1,
    player_name: "Alice",
    player_avatar: "/cartas/alice.png",
    player_secrets: [
      { secret_id: 101, card_id: 201, description: "2", revelado: false },
      { secret_id: 102, card_id: 202, description: "3", revelado: false },
    ],
    player_cards: [
      { card_id: 201 },
      { card_id: 202 },
    ],
  },
  {
    player_id: 2,
    player_name: "Bob",
    player_avatar: "/cartas/bob.png",
    player_secrets: [
      { secret_id: 103, card_id: 203, description: "4", revelado: false },
      { secret_id: 104, card_id: 204, description: "5", revelado: false },
    ],
    player_cards: [
      { card_id: 203 },
      { card_id: 204 },
    ],
  },
];

function Wrapper(props: any) {
  const [players, setPlayers] = useState(mockPlayers);
  return <Jugadores {...props} players={players} setPlayers={setPlayers} />;
}

describe("Jugadores", () => {
  beforeEach(() => {
    Object.keys(handlers).forEach(key => delete handlers[key]);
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

<<<<<<< .merge_file_RcSvnf
  it("renderiza 3 cartas de secreto para cada jugador NO propio (para mi slot no hay ocultas)", () => {
=======
  it("renderiza 2 cartas de secreto para cada jugador", () => {
>>>>>>> .merge_file_kxPmoQ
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
<<<<<<< .merge_file_RcSvnf
    // Para cada jugador distinto de mí, debe haber 3 imágenes de secreto oculto
=======

    // Para cada jugador, debe haber 2 imágenes de secreto
>>>>>>> .merge_file_kxPmoQ
    mockPlayers.forEach((player, i) => {
      const slot = screen.getByTestId(`player-slot-${i}`);
      const secretos = slot.querySelectorAll("img.secreto_jugadores");
<<<<<<< .merge_file_RcSvnf
      if (player.player_id === 1) {
        // Mi propio slot no muestra secretos ocultos
        expect(secretos.length).toBe(0);
      } else {
        expect(secretos.length).toBe(3);
      }
      // Verifica que el src sea el esperado
      secretos.forEach(s => expect(s.getAttribute("src")).toBe("/cartas/5.png"));
=======
      expect(secretos.length).toBe(2);
      
      // Verifica que el src sea el esperado (carta oculta)
      secretos.forEach(s =>
        expect(s.getAttribute("src")).toBe("/cartas/5.png")
      );
>>>>>>> .merge_file_kxPmoQ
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
      handlers["revelar_secreto"].forEach(h => h(payload));
    });

    // Esperar que cambie la carta revelada
    await waitFor(() => {
      const carta2 = screen.getByAltText("Carta 2");
      expect(carta2).toHaveAttribute("src", "/cartas/2.png");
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
          { secret_id: 101, card_id: 201, description: "2", revelado: true },
          { secret_id: 102, card_id: 202, description: "3", revelado: false },
        ],
        player_cards: [{ card_id: 201 }, { card_id: 202 }],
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
      handlers["ocultar_secreto"].forEach(h => h(payload));
    });

    // Esperar que la carta vuelva a estar oculta
    await waitFor(() => {
      const cartaOculta = document.getElementById("secreto_jugadores_201");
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
          { secret_id: 103, card_id: 203, description: "4", revelado: true },
        ],
        player_cards: [{ card_id: 203 }],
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
      handlers["revelar_secreto"].forEach(h => h(payloadRevelar));
    });

    // Verificar que tiene la clase de revelar
    await waitFor(() => {
      const popup = document.querySelector(".notification-popup-revelar");
      expect(popup).toBeInTheDocument();
    });
  });
})
