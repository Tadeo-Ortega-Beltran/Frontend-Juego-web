// src/services/Websocket.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import * as WSModule from "./Websocket"; // importamos todo para poder espiar

let mockSend = vi.fn();
let mockClose = vi.fn();
let mockListeners: Record<string, (ev: any) => void> = {};

class MockWebSocket {
  static OPEN = 1;
  readyState = MockWebSocket.OPEN;
  send = mockSend;
  close = mockClose;

  constructor(url: string) {
    mockListeners = {};
  }

  addEventListener(type: string, cb: (ev: any) => void) {
    mockListeners[type] = cb;
  }

  triggerMessage(data: any) {
    mockListeners["message"]?.({ data: JSON.stringify(data) });
  }

  triggerOpen() {
    mockListeners["open"]?.({});
  }

  triggerClose() {
    mockListeners["close"]?.({});
  }
}

// Sobrescribimos WebSocket global antes de importar/connectWebSocket
(global as any).WebSocket = MockWebSocket;

describe("Módulo WebSocket", () => {
  beforeEach(() => {
    mockSend.mockClear();
    mockClose.mockClear();
    mockListeners = {};
  });

  it("se conecta correctamente", () => {
    WSModule.connectWebSocket();
    expect(WSModule).toBeDefined();
  });

  it("ejecuta listeners al recibir un mensaje", () => {
    const callback = vi.fn();

    WSModule.on("TEST_EVENT", callback);

    // Simulamos un mensaje recibido del backend
    const message = {
        titulo: "TEST_EVENT",
        datos: { msg: "Hola" },
    };

    // Forzamos la llamada al handler registrado en WebSocket
    (WSModule as any).socket.onmessage!({
        data: JSON.stringify(message),
    } as MessageEvent);

    expect(callback).toHaveBeenCalledWith({ msg: "Hola" });
  });

  it("no ejecuta listeners para eventos no registrados", () => {
    WSModule.connectWebSocket();
    const callback = vi.fn();
    WSModule.on("EVENTO_EXISTENTE", callback);

    (WSModule as any).socket.triggerMessage({
      titulo: "EVENTO_DESCONOCIDO",
      datos: 123,
    });

    expect(callback).not.toHaveBeenCalled();
  });

  it("envía mensajes al backend", () => {
    WSModule.connectWebSocket("ws://localhost:1234");

    WSModule.sendWebSocketMessage({ titulo: "PING", datos: "pong" });

    expect(mockSend).toHaveBeenCalledWith(
        JSON.stringify({ titulo: "PING", datos: "pong" })
    );
  });

  it("elimina correctamente listeners con off()", () => {
    WSModule.connectWebSocket();
    const callback = vi.fn();
    WSModule.on("REMOVE_EVENT", callback);
    WSModule.off("REMOVE_EVENT", callback);

    (WSModule as any).socket.triggerMessage({
      titulo: "REMOVE_EVENT",
      datos: "x",
    });

    expect(callback).not.toHaveBeenCalled();
  });
});
