import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Barajas from "./Barajas.tsx";

// Mock básico para el sistema de eventos Websocket
const handlers: Record<string, Function[]> = {};

vi.mock("../services/Websocket", () => ({
  on: (event: string, handler: Function) => {
    handlers[event] = handlers[event] || [];
    handlers[event].push(handler);
  },
  off: (event: string, handler: Function) => {
    if (handlers[event]) {
      handlers[event] = handlers[event].filter(h => h !== handler);
    }
  },
  connectWebSocket: vi.fn(),
}));

describe("Barajas", () => {
  beforeEach(() => {
    // Limpiar handlers antes de cada test
    Object.keys(handlers).forEach(key => delete handlers[key]);
  });

  it("renderiza el contenedor y las imágenes iniciales", () => {
    render(<Barajas />);
    expect(document.getElementById("barajas")).toBeInTheDocument();

    const draw = screen.getByRole("img", { hidden: true, name: "" });
    expect(draw).toBeInTheDocument();
    expect(draw).toHaveAttribute("src", "src/assets/cartas/deck_izq.png");

    const lastCard = document.getElementById("last_card");
    expect(lastCard).toBeInTheDocument();
    expect(lastCard?.getAttribute("src")).toBe("src/assets/cartas/1.png");
  });

  it("actualiza la carta cuando llega el evento jugador_descarta", () => {
    render(<Barajas />);
    // Simular evento del Websocket
    const payload = { deck_d: [4, 9, 12] };
    handlers["jugador_descarta"].forEach(h => h(payload));

    const lastCard = document.getElementById("last_card");
    expect(lastCard).toBeInTheDocument();
    expect(lastCard?.getAttribute("src")).toBe("src/assets/cartas/12.png");
  });

  it("no cambia la carta si deck_d está vacío o no existe", () => {
    render(<Barajas />);
    // Evento con deck_d vacío
    handlers["jugador_descarta"].forEach(h => h({ deck_d: [] }));

    let lastCard = document.getElementById("last_card");
    expect(lastCard?.getAttribute("src")).toBe("src/assets/cartas/1.png");

    // Evento sin deck_d
    handlers["jugador_descarta"].forEach(h => h({}));

    lastCard = document.getElementById("last_card");
    expect(lastCard?.getAttribute("src")).toBe("src/assets/cartas/1.png");
  });
});