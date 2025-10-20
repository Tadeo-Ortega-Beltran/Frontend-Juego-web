// src/services/Websocket.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import * as WSModule from "./Websocket"; // importamos todo para poder espiar

let mockSend = vi.fn();
let mockClose = vi.fn();
let mockListeners: Record<string, (ev: any) => void> = {};

class MockWebSocket {
  static OPEN = 1;
  static instances = 0;
  readyState = MockWebSocket.OPEN;
  send = mockSend;
  close = mockClose;
  lastUrl?: string;

  constructor(url: string) {
    mockListeners = {};
    MockWebSocket.instances += 1;
    this.lastUrl = url;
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
(globalThis as any).WebSocket = MockWebSocket;

describe("Módulo WebSocket", () => {
  beforeEach(() => {
    mockSend.mockClear();
    mockClose.mockClear();
    mockListeners = {};
    MockWebSocket.instances = 0;
    // reset módulo entre tests
    (WSModule as any).__resetForTests?.();
  });

  it("se conecta correctamente", () => {
    WSModule.connectWebSocket();
    expect(WSModule).toBeDefined();
    expect(MockWebSocket.instances).toBe(1);
  });

  it("ejecuta listeners al recibir un mensaje", () => {
    WSModule.connectWebSocket();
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

    (WSModule as any).socket.onmessage!({
      titulo: "EVENTO_DESCONOCIDO",
      datos: 123,
    } as any);

    expect(callback).not.toHaveBeenCalled();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // además, si viene un evento sin listeners explícitos
    (WSModule as any).socket.onmessage!({ data: JSON.stringify({ titulo: "SIN_LISTENER" }) } as any);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("envía mensajes al backend", () => {
    WSModule.connectWebSocket();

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

    (WSModule as any).socket.onmessage!({
      titulo: "REMOVE_EVENT",
      datos: "x",
    } as any);

    expect(callback).not.toHaveBeenCalled();
  });

  it("no abre segunda conexión si ya hay una (idempotente)", () => {
    WSModule.connectWebSocket();
    WSModule.connectWebSocket();
    expect(MockWebSocket.instances).toBe(1);
  });

  it("maneja error al parsear JSON en onmessage", () => {
    WSModule.connectWebSocket();
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    // simular mensaje no JSON
    (WSModule as any).socket.onmessage!({ data: "{no-json" });
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it("onclose limpia socket y permite reconectar", () => {
    WSModule.connectWebSocket();
    // disparar close
    (WSModule as any).socket.onclose?.({});
    expect((WSModule as any).socket).toBeNull();
    // reconectar
    WSModule.connectWebSocket();
    expect(MockWebSocket.instances).toBe(2);
  });

  it("onerror registra el error", () => {
    WSModule.connectWebSocket();
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    (WSModule as any).socket.onerror?.(new Error('boom'));
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it("sendWebSocketMessage da error si no hay conexión", () => {
    // sin conectar
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    WSModule.sendWebSocketMessage({ titulo: 'X' });
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it("invoca múltiples listeners del mismo evento", () => {
    WSModule.connectWebSocket();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    WSModule.on('EV_MULTI', cb1);
    WSModule.on('EV_MULTI', cb2);
    (WSModule as any).socket.onmessage!({ data: JSON.stringify({ titulo: 'EV_MULTI', datos: 42 }) } as any);
    expect(cb1).toHaveBeenCalledWith(42);
    expect(cb2).toHaveBeenCalledWith(42);
  });

  it("off quita solo el callback indicado si hay varios", () => {
    WSModule.connectWebSocket();
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    WSModule.on('EV_REMOVE_ONE', cb1);
    WSModule.on('EV_REMOVE_ONE', cb2);
    WSModule.off('EV_REMOVE_ONE', cb1);
    (WSModule as any).socket.onmessage!({ data: JSON.stringify({ titulo: 'EV_REMOVE_ONE', datos: 'ok' }) } as any);
    expect(cb1).not.toHaveBeenCalled();
    expect(cb2).toHaveBeenCalledWith('ok');
  });
});
