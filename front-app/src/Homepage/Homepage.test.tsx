import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import Homepage from "./Homepage.tsx";

// Mock de GameList
vi.mock("../GameList/GameList", () => ({
  default: (props: any) => <div>Mock GameList</div>,
}));

describe("Homepage component", () => {
  it("renderiza títulos y botón", async () => {
    const mockSetScreen = vi.fn();

    render(<Homepage setScreen={mockSetScreen} />);

    // Verificar títulos
    expect(screen.getByText("AGATHA CHRISTIE'S")).toBeInTheDocument();
    expect(screen.getByText("DEATH ON THE CARDS")).toBeInTheDocument();

    // Verificar que el GameList mockeado se renderizó
    expect(screen.getByText("Mock GameList")).toBeInTheDocument();

    // Verificar botón
    const button = screen.getByRole("button", { name: /crear partida/i });
    expect(button).toBeInTheDocument();

    // Verificar si el boton crear partida llama a la funcion setScreen
    await userEvent.click(button);

    expect(mockSetScreen).toHaveBeenCalledWith("form_create_game");
  });
});
