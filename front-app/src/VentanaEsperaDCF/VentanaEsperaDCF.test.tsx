/** @vitest-environment jsdom */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, test, expect } from 'vitest';

import VentanaEsperaDCF from './VentanaEsperaDCF';

describe('VentanaEsperaDCF', () => {

  test('no renderiza nada cuando isOpen es false', () => {
    // 1. Renderizamos el componente con isOpen={false}
    const { container } = render(<VentanaEsperaDCF isOpen={false} />);

    // 2. Verificamos que el texto principal no esté en el documento
    expect(
      screen.queryByText('Esperando a que los demás jugadores elijan...')
    ).not.toBeInTheDocument();

    // 3. Verificamos que el componente realmente devolvió 'null'
    expect(container.firstChild).toBeNull();
  });

  test('renderiza el modal de espera cuando isOpen es true', () => {
    // 1. Renderizamos el componente con isOpen={true}
    render(<VentanaEsperaDCF isOpen={true} />);

    // 2. Verificamos que todos los textos clave estén visibles
    expect(screen.getByText('Dead Card Folly')).toBeInTheDocument();
    expect(screen.getByText('Tu carta ha sido seleccionada.')).toBeInTheDocument();
    expect(
      screen.getByText('Esperando a que los demás jugadores elijan...')
    ).toBeInTheDocument();
  });

  test('aparece y desaparece cuando la prop isOpen cambia', () => {
    // 1. Empezamos con el modal cerrado
    const { rerender } = render(<VentanaEsperaDCF isOpen={false} />);
    expect(
      screen.queryByText('Esperando a que los demás jugadores elijan...')
    ).not.toBeInTheDocument();

    // 2. Re-renderizamos con isOpen={true}
    rerender(<VentanaEsperaDCF isOpen={true} />);
    expect(
      screen.getByText('Esperando a que los demás jugadores elijan...')
    ).toBeInTheDocument();

    // 3. Re-renderizamos de nuevo con isOpen={false}
    rerender(<VentanaEsperaDCF isOpen={false} />);
    expect(
      screen.queryByText('Esperando a que los demás jugadores elijan...')
    ).not.toBeInTheDocument();
  });
});