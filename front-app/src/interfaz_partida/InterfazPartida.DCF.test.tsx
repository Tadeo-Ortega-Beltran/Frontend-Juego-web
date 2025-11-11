/** @vitest-environment jsdom */

import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import InterfazPartida, { type Card } from "./InterfazPartida";
import { vi, describe, test, expect, beforeEach } from "vitest";

/* ---------- HOISTED MOCKS & HELPERS ---------- */
let listeners: Record<string, (payload: any) => void> = {};

const { MockApi } = vi.hoisted(() => {
  return {
    MockApi: {
      getData: vi.fn(),
      putData: vi.fn(),
    },
  };
});
vi.mock("../services/Api", () => ({ default: MockApi }));

const { MockWebsocket } = vi.hoisted(() => {
  return {
    MockWebsocket: {
      on: vi.fn((eventName: string, cb: (payload: any) => void) => {
        listeners[eventName] = cb;
      }),
      off: vi.fn((eventName: string, cb: (payload: any) => void) => {
        if (listeners[eventName] === cb) delete listeners[eventName];
      }),
      connectWebSocket: vi.fn(() => {
        // opcional: marcar que se conectó, no hace nada más en tests
      }),
    },
  };
});
// exportamos las tres funciones que tu aplicación espera
vi.mock("../services/Websocket", () => ({
  on: MockWebsocket.on,
  off: MockWebsocket.off,
  connectWebSocket: MockWebsocket.connectWebSocket,
}));

const { MockPanelJugador } = vi.hoisted(() => ({
  MockPanelJugador: vi.fn(() =>
    React.createElement("div", { "data-testid": "panel-jugador-mock" })
  ),
}));
vi.mock("./PanelJugador", () => ({ default: MockPanelJugador }));

const { MockElegirCartasDCF } = vi.hoisted(() => ({
  MockElegirCartasDCF: vi.fn((props: any) =>
    React.createElement("div", {
      "data-testid": "modal-dcf-mock",
      "data-isopen": props.isOpen,
      "data-cartas": JSON.stringify(props.cartas),
    })
  ),
}));
vi.mock(
  "../ElegirCartasDeadCardFolly/ElegirCartasDeadCardFolly",
  () => ({ default: MockElegirCartasDCF })
);

const { MockVentanaEsperaDCF } = vi.hoisted(() => ({
  MockVentanaEsperaDCF: vi.fn((props: any) =>
    React.createElement("div", { "data-testid": "ventana-espera-mock", "data-isopen": props.isOpen })
  ),
}));
vi.mock("../VentanaEsperaDCF/VentanaEsperaDCF", () => ({ default: MockVentanaEsperaDCF }));

/* ---------- DATOS DE PRUEBA ---------- */
const myPlayerID = 1;
const otherPlayerID = 2;
const mockGameId = 10;

const dcfCard: Card = { card_id: 19, description: "19", card_type: "event", game_id: mockGameId, player_id: myPlayerID };
const cardToTrade: Card = { card_id: 101, description: "AAA", card_type: "set", game_id: mockGameId, player_id: myPlayerID };
const otherCard: Card = { card_id: 102, description: "BBB", card_type: "set", game_id: mockGameId, player_id: myPlayerID };

const initialHand: Card[] = [dcfCard, cardToTrade, otherCard];

// AdaptPlayers de InterfazPartida espera keys: name, avatar, hand_cards, hand_secrets
const mockPlayersRaw = [
  { player_id: 1, name: "Yo", avatar: "avatar1.png", hand_secrets: [], hand_cards: initialHand },
  { player_id: 2, name: "Jugador 2", avatar: "avatar2.png", hand_secrets: [], hand_cards: [] },
];

const mockGetDataResponse = {
  players: mockPlayersRaw,
  current_turn_player_id: 1,
  draft_cards: [],
  turnos: [1, 2],
};

/* Helper para disparar eventos WS desde el test */
const simulateWsEvent = (eventName: string, payload: any) => {
  const cb = listeners[eventName];
  if (cb) {
    act(() => cb(payload));
  }
};

beforeEach(() => {
  vi.clearAllMocks();
  listeners = {};

  // getData devuelve la respuesta inicial y luego "cuelga" (para evitar reentradas)
  MockApi.getData.mockResolvedValueOnce(mockGetDataResponse).mockImplementation(() => new Promise(() => {}));

  MockApi.putData.mockResolvedValue({});
});

test("InterfazPartida - flujo completo Dead Card Folly (DCF)", async () => {
  render(
    <InterfazPartida
      setScreen={() => {}}
      gameId={mockGameId}
      player={{ player_id: myPlayerID }}
      setGanadores={() => {}}
    />
  );

  // 1) Esperar que PanelJugador sea renderizado y reciba las 3 cartas iniciales
  await waitFor(() => {
    const lastCallArgs = (MockPanelJugador.mock.calls as any[]).at(-1);
    const panelProps = lastCallArgs?.[0] as any;
    expect(panelProps).toBeDefined();
    expect(Array.isArray(panelProps.myCards)).toBe(true);
    expect(panelProps.myCards).toHaveLength(3);
  });

  // 2) Simular que el jugador juega la carta DCF utilizando el handler que InterfazPartida pasa
  const panelPropsCallArgs = (MockPanelJugador.mock.calls as any[]).at(-1);
  const panelProps = panelPropsCallArgs?.[0] as any;
  if (!panelProps) throw new Error("PanelJugador props no disponibles");
  // El nombre exacto del handler puede variar: adaptalo si tu PanelJugador usa otra prop
  const jugarFn = panelProps.onJugarCarta ?? panelProps.onPlayCard ?? panelProps.playCard ?? panelProps.jugarCarta;
  if (typeof jugarFn !== "function") throw new Error("PanelJugador mock no expone el handler esperado para jugar carta.");

  await act(async () => {
    await jugarFn(dcfCard);
  });

  // Verificar que se intentó llamar a la API para jugar la carta
  expect(MockApi.putData).toHaveBeenCalledWith("jugar_carta", {
    player_id: myPlayerID,
    game_id: mockGameId,
    card_ids: [dcfCard.card_id],
  });

  // 3) Backend envia evento 'elegir_cartas' para DCF -> modal debe abrirse
  const dcfGlobalEventId = 1025;
  const pairs = [
    { from_player_id: 1, to_player_id: 2 },
    { from_player_id: 2, to_player_id: 1 },
  ];

  simulateWsEvent("elegir_cartas", {
    event_name: "dead_card_folly",
    event_card_id: dcfGlobalEventId,
    pairs,
  });

  // El modal DCF recibe las cartasSnapshot (la mano menos la carta de evento)
  await waitFor(() => {
    const modal = screen.getByTestId("modal-dcf-mock");
    expect(modal).toBeDefined();
    expect(modal.getAttribute("data-isopen")).toBe("true");
    const cartas = JSON.parse(modal.getAttribute("data-cartas") || "[]");
    // La carta de evento (dcfCard) se excluye de la foto -> quedan 2 cartas
    expect(cartas).toHaveLength(2);
  });

  // 4) Simular la elección de una carta desde el modal DCF
  const modalProps = MockElegirCartasDCF.mock.calls[MockElegirCartasDCF.mock.calls.length - 1][0];
  // Ajusta el nombre del handler si tu modal usa otro
  const elegirFn = modalProps.onCartaSeleccionada ?? modalProps.onChoose ?? modalProps.onSelect ?? modalProps.elegirCarta;
  if (typeof elegirFn !== "function") throw new Error("Mock modal DCF no expone handler de selección.");

  await act(async () => {
    await elegirFn(cardToTrade);
  });

  // Buscar la llamada a elegir_carta entre todas las llamadas
  const elegirCartaCall = MockApi.putData.mock.calls.find(([endpoint]) => endpoint === "elegir_carta");
  expect(elegirCartaCall).toBeTruthy();
  const [, elegirPayload] = elegirCartaCall!;
  expect(elegirPayload).toEqual(
    expect.objectContaining({
      player_id: myPlayerID,
      game_id: mockGameId,
      selected_card_id: cardToTrade.card_id,
      event_name: "dead_card_folly",
      event_card_id: dcfGlobalEventId,
      to_player_id: otherPlayerID,
    })
  );
  // available_cards debe contener las cartas set, ignorando posibles campos extra añadidos
  expect(elegirPayload.available_cards).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ card_id: cardToTrade.card_id, description: cardToTrade.description }),
      expect.objectContaining({ card_id: otherCard.card_id, description: otherCard.description }),
    ])
  );

  // Verificar también que la primera llamada fue jugar_carta
  const firstCall = MockApi.putData.mock.calls[0];
  expect(firstCall[0]).toBe("jugar_carta");
  expect(firstCall[1]).toEqual(
    expect.objectContaining({
      player_id: myPlayerID,
      game_id: mockGameId,
      card_ids: expect.arrayContaining([dcfCard.card_id]),
    })
  );

  // Modal de espera se abre
  await waitFor(() => {
    const espera = screen.getByTestId("ventana-espera-mock");
    expect(espera.getAttribute("data-isopen")).toBe("true");
  });

  // 5) Simular llegada de 2 eventos 'carta_enviada' (uno por cada intercambio)
  simulateWsEvent("carta_enviada", {
    from_player_id: 2,
    to_player_id: 1,
    from_player_hand: [],
    to_player_hand: [cardToTrade, otherCard],
  });

  let esperaModal = screen.getByTestId("ventana-espera-mock");
  expect(esperaModal.getAttribute("data-isopen")).toBe("true");

  // Segundo evento completa el proceso
  simulateWsEvent("carta_enviada", {
    from_player_id: 1,
    to_player_id: 2,
    from_player_hand: [otherCard],
    to_player_hand: [cardToTrade],
  });

  // Ventana de espera se cierra
  await waitFor(() => {
    const cierre = screen.getByTestId("ventana-espera-mock");
    expect(cierre.getAttribute("data-isopen")).toBe("false");
  });
});