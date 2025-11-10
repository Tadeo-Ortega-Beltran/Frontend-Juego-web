import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, describe, vi } from "vitest";
import PantallaRevelarAsesino from "./PantallaGanarDS";

describe("PantallaGanarDS", () => {
  const asesinoMock = { name: "Juan", avatar: "/avatars/juan.png" };
  const compliceMock = { name: "Pedro", avatar: "/avatars/pedro.png" };

  it("muestra correctamente el asesino", () => {
    const setScreen = vi.fn();

    render(
      <PantallaRevelarAsesino
        asesino={asesinoMock}
        complice={null}
        setScreen={setScreen}
      />,
    );

    expect(
      screen.getByText(
        "Todos Los Inocentes Estan En Desgracia Social!! Ganadores:",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Asesino")).toBeInTheDocument();
    expect(screen.getByText("Juan")).toBeInTheDocument();
    expect(screen.queryByText("Complice")).not.toBeInTheDocument(); // No debe mostrarse
  });

  it("muestra el cómplice cuando existe", () => {
    const setScreen = vi.fn();

    render(
      <PantallaRevelarAsesino
        asesino={asesinoMock}
        complice={compliceMock}
        setScreen={setScreen}
      />,
    );

    expect(screen.getByText("Complice")).toBeInTheDocument();
    expect(screen.getByText("Pedro")).toBeInTheDocument();
  });

  it("el botón vuelve a la homepage", () => {
    const setScreen = vi.fn();

    render(
      <PantallaRevelarAsesino
        asesino={asesinoMock}
        complice={null}
        setScreen={setScreen}
      />,
    );

    const button = screen.getByRole("button", { name: /volver a la lista/i });
    fireEvent.click(button);

    expect(setScreen).toHaveBeenCalledTimes(1);
    expect(setScreen).toHaveBeenCalledWith("homepage");
  });
});
