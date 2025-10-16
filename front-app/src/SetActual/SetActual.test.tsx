import { render, screen, act } from "@testing-library/react";
import { describe, it, vi, beforeEach, expect } from "vitest";
import SetActual, { Card } from "./SetActual";
import { on, off } from "../services/Websocket";

vi.mock("../services/Websocket", () => ({
  on: vi.fn(),
  off: vi.fn(),
}));

describe("SetActual", () => {
  const mockCards: Card[] = [
    { card_id: 1, description: "10" },
    { card_id: 2, description: "11" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra las cartas cuando se recibe el evento set_creado", () => {
    render(<SetActual />);

    // Obtener el handler registrado
    const handler = (on as any).mock.calls.find(([event]) => event === "set_creado")[1];

    // Simular evento con cartas
    act(() => {
      handler({ set_cards: mockCards });
    });

    // Verificar que se renderizan las imágenes
    mockCards.forEach((card) => {
      expect(screen.getByAltText(`Card ${card.description}`)).toBeInTheDocument();
      expect(screen.getByAltText(`Card ${card.description}`)).toHaveAttribute(
        "src",
        `/cartas/${card.description}.png`
      );
    });
  });

  it("muestra mensaje cuando no hay cartas", () => {
    render(<SetActual />);

    // El mensaje por defecto
    expect(screen.getByText("no hay set detective en juego")).toBeInTheDocument();
  });

  it("se desuscribe del evento al desmontar", () => {
    const { unmount } = render(<SetActual />);

    const handler = (on as any).mock.calls.find(([event]) => event === "set_creado")[1];

    // Desmontar el componente
    unmount();

    // Verificar que off fue llamado con el handler correcto
    expect(off).toHaveBeenCalledWith("set_creado", handler);
  });
});
