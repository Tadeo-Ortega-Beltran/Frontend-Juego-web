import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { describe, test, expect, vi } from 'vitest';
import VentanaEarlyTrainToPaddington from './VentanaEarlyTrainToPaddington';
import {on, off} from "../services/Websocket"

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

vi.mock("../services/Api", () => ({
  default: {
    putData: vi.fn(() => Promise.resolve()),
  }
}));

vi.mock("../services/Websocket", () => ({
  on: vi.fn(),
  off: vi.fn(),
}));  

function emitirEventoPendiente(data) {
  // tomar la última llamada a on("evento_pendiente")
  const handlerCall = [...on.mock.calls]
    .reverse()
    .find(call => call[0] === "evento_pendiente");

  if (!handlerCall) throw new Error("No hay suscripción a evento_pendiente");

  const callback = handlerCall[1];
  callback(data);
}

describe('VentanaDelayEscape', () => {

  test('no debería renderizarse si isOpen es false', () => {
    render(
      <VentanaEarlyTrainToPaddington
        isOpen={false}
        mensaje="Hola"
        onCerrar={() => {}} 
        myCards={[]}
        myPlayerID={10}
        gameId={1}
      />
    );

    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
  });

  test('debería renderizar el mensaje y el botón si isOpen es true', () => {
    const mensajeDePrueba = "Este es un mensaje de prueba";
    render(
      <VentanaEarlyTrainToPaddington
        isOpen={true}
        mensaje={mensajeDePrueba}
        onCerrar={() => {}} 
        myCards={[]}
        myPlayerID={10}
        gameId={1}
      />
    );

    expect(screen.getByText(mensajeDePrueba)).toBeInTheDocument();
    expect(screen.getByText("Confirmar Evento")).toBeInTheDocument();
  });

  test("si soy el actor, se muestra el botón Confirmar", () => {
    render(
      <VentanaEarlyTrainToPaddington
        isOpen={true}
        mensaje="Test"
        onCerrar={() => {}}
        myCards={[]}
        myPlayerID={10}
        gameId={1}
      />
    );

    emitirEventoPendiente({
      event_card_id: 5,
      actor_player_id: 10   // soy yo
    });

    expect(screen.getByText("Confirmar Evento")).toBeInTheDocument();
    expect(screen.queryByText("Mocked NotSoFast")).not.toBeInTheDocument();
  });

  test("si NO soy el actor, se muestra NotSoFast", async () => {
    render(
      <VentanaEarlyTrainToPaddington
        isOpen={true}
        mensaje="Test"
        onCerrar={() => {}}
        myCards={[]}
        myPlayerID={10}
        gameId={1}
      />
    );

    await waitFor(() => {
      expect(on).toHaveBeenCalledWith("evento_pendiente", expect.any(Function));
    });

    await act(async () => {
      emitirEventoPendiente({
        event_card_id: 5,
        actor_player_id: 99
      });
    });

    await waitFor(async () => {
      expect(screen.getByText("Mocked NotSoFast")).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.queryByText("Confirmar Evento")).not.toBeInTheDocument();
    });
  })
});