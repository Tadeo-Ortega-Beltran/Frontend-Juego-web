import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Barajas from "./Barajas.tsx";

/*El test verifica:
    Renderizado inicial de contenedor e imágenes.
    Que la carta cambia al recibir el evento correcto.
    Que la carta no cambia ante eventos vacíos o sin datos.
*/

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

    // Usar getByAltText para identificar cada imagen
    const draw = screen.getByAltText("mazo");
    expect(draw).toBeInTheDocument();
    expect(draw).toHaveAttribute("src", "src/assets/cartas/deck_izq.png");

    const lastCard = screen.getByAltText("última carta");
    expect(lastCard).toBeInTheDocument();
    expect(lastCard).toHaveAttribute("src", "src/assets/cartas/1.png");
  });

  it("actualiza la carta cuando llega el evento jugador_descarta", async () => {
    render(<Barajas />);
    const payload = { deck_d: [4, 9, 12] };

    await act(async () => {
      handlers["jugador_descarta"].forEach(h => h(payload));
    });

    await waitFor(() => {
      const lastCard = screen.getByAltText("última carta");
      expect(lastCard).toHaveAttribute("src", "src/assets/cartas/12.png");
    });
  });

  it("no cambia la carta si deck_d está vacío o no existe", async () => {
    render(<Barajas />);
    // Evento con deck_d vacío
    await act(async () => {
      handlers["jugador_descarta"].forEach(h => h({ deck_d: [] }));
    });

    let lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "src/assets/cartas/1.png");

    // Evento sin deck_d
    await act(async () => {
      handlers["jugador_descarta"].forEach(h => h({}));
    });

    lastCard = screen.getByAltText("última carta");
    expect(lastCard).toHaveAttribute("src", "src/assets/cartas/1.png");
  });
});