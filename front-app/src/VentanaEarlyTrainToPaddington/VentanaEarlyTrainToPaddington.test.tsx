import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, test, expect, vi } from 'vitest';
import VentanaDelayEscape from './VentanaEarlyTrainToPaddington';

vi.mock("../NotSoFastComponent/NotSoFast", () => ({
  default: () => <div>Mocked NotSoFast</div>,
}));

describe('VentanaDelayEscape', () => {

  test('no debería renderizarse si isOpen es false', () => {
    render(
      <VentanaDelayEscape 
        isOpen={false}
        mensaje="Hola"
        onCerrar={() => {}} 
      />
    );

    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
  });

  test('debería renderizar el mensaje y el botón si isOpen es true', () => {
    const mensajeDePrueba = "Este es un mensaje de prueba";
    render(
      <VentanaDelayEscape 
        isOpen={true}
        mensaje={mensajeDePrueba}
        onCerrar={() => {}} 
      />
    );

    expect(screen.getByText(mensajeDePrueba)).toBeInTheDocument();
    expect(screen.getByText("Cerrar")).toBeInTheDocument();
  });

  test('debería llamar a onCerrar al hacer clic en el botón', () => {
    const mockOnCerrar = vi.fn();

    render(
      <VentanaDelayEscape 
        isOpen={true}
        mensaje="Test"
        onCerrar={mockOnCerrar} 
      />
    );

    fireEvent.click(screen.getByText("Cerrar"));

    expect(mockOnCerrar).toHaveBeenCalledTimes(1);
  });
});