import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import PantallaVictoria from "./PantallaVictoria";

describe("PantallaVictoria", () => {
  it("muestra el asesino cuando hay un solo ganador", () => {
    render(<PantallaVictoria ganadores={["Alice"]} />);
    expect(screen.getByText(/asesino/i)).toBeInTheDocument();
    expect(screen.getByText(/Alice/)).toBeInTheDocument();
  });

  it("muestra asesino y cómplice cuando hay dos ganadores", () => {
    render(<PantallaVictoria ganadores={["Alice", "Bob"]} />);
    expect(screen.getByText(/asesino/i)).toBeInTheDocument();
    expect(screen.getByText(/Alice/)).toBeInTheDocument();
    expect(screen.getByText(/cómplice/i)).toBeInTheDocument();
    expect(screen.getByText(/Bob/)).toBeInTheDocument();
  });

  it("muestra mensaje alternativo si no hay ganadores", () => {
    render(<PantallaVictoria ganadores={[]} />);
    expect(screen.getByText(/no hay ganadores/i)).toBeInTheDocument();
  });

  it("muestra mensaje alternativo si ganadores es undefined", () => {
    // @ts-expect-error: probando caso sin prop
    render(<PantallaVictoria />);
    expect(screen.getByText(/no hay ganadores/i)).toBeInTheDocument();
  });

});