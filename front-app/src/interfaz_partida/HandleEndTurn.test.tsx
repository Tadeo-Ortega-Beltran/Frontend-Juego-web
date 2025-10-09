import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
import * as Websocket from '../services/Websocket';

// Mock de los módulos
vi.mock('../services/Api');
vi.mock('../services/Websocket');
vi.mock('./Jugadores', () => ({
  default: () => <div>Jugadores Mock</div>
}));
vi.mock('./Barajas', () => ({
  default: () => <div>Barajas Mock</div>
}));

describe('InterfazPartida - handleEndTurn (Robar cartas y Pasar turno)', () => {
  const mockSetScreen = vi.fn();
  const mockGameId = 1;
  const mockPlayer = {
    player_id: 1,
    name: 'Jugador 1',
    avatar: 'avatar1.png'
  };

  const mockPartidaData = {
    players: [
      {
        player_id: 1,
        name: 'Jugador 1',
        avatar: 'avatar1.png',
        hand_cards: [
          { card_id: 1, card_type: 'normal', description: 'carta1', discarded: false },
          { card_id: 2, card_type: 'normal', description: 'carta2', discarded: false }
        ],
        hand_secrets: [],
        murderer: false,
        accomplice: false,
        is_host: true
      },
      {
        player_id: 2,
        name: 'Jugador 2',
        avatar: 'avatar2.png',
        hand_cards: [],
        hand_secrets: [],
        murderer: false,
        accomplice: false,
        is_host: false
      }
    ],
    current_turn_player_id: 1,
    murderer_player_id: null,
    accomplice_player_id: null
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock de Api.getData para obtener datos de la partida
    vi.mocked(Api.getData).mockResolvedValue(mockPartidaData);
    
    // Mock de websocket
    vi.mocked(Websocket.on).mockImplementation(() => {});
    vi.mocked(Websocket.off).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Funcionalidad de Robar Cartas', () => {
    it('debe llamar a la API de robar cartas con los parámetros correctos', async () => {
      const mockRobarResponse = {
        player_id: 1,
        new_player_hand: [
          { card_id: 1, card_type: 'normal', description: 'carta1', discarded: false },
          { card_id: 2, card_type: 'normal', description: 'carta2', discarded: false },
          { card_id: 3, card_type: 'normal', description: 'carta3', discarded: false }
        ]
      };

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce(mockRobarResponse);
      // Mock para pasar turno
      vi.mocked(Api.putData).mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      await waitFor(() => {
        expect(Api.getData).toHaveBeenCalledWith(`partida/${mockGameId}/iniciada`);
      });

      // Seleccionar una carta
      const carta1 = await screen.findByAltText('Carta carta1');
      await userEvent.click(carta1);

      // Descartar las cartas seleccionadas
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      // Esperar que aparezca el botón de terminar turno
      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith(
          `robar/${mockGameId}/${mockPlayer.player_id}`
        );
      });
    });

    it('debe actualizar las cartas del jugador después de robar', async () => {
      const mockRobarResponse = {
        player_id: 1,
        new_player_hand: [
          { card_id: 3, card_type: 'normal', description: 'carta_nueva1', discarded: false },
          { card_id: 4, card_type: 'normal', description: 'carta_nueva2', discarded: false },
          { card_id: 5, card_type: 'normal', description: 'carta_nueva3', discarded: false }
        ]
      };

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce(mockRobarResponse);
      // Mock para pasar turno
      vi.mocked(Api.putData).mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      await waitFor(() => {
        expect(screen.getByAltText('Carta carta1')).toBeInTheDocument();
      });

      // Seleccionar y descartar una carta
      const carta1 = screen.getByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(screen.getByAltText('Carta carta_nueva1')).toBeInTheDocument();
        expect(screen.getByAltText('Carta carta_nueva2')).toBeInTheDocument();
        expect(screen.getByAltText('Carta carta_nueva3')).toBeInTheDocument();
      });
    });

    it('NO debe actualizar las cartas si el player_id no coincide', async () => {
      const mockRobarResponse = {
        player_id: 2, // Diferente al jugador actual
        new_player_hand: [
          { card_id: 10, card_type: 'normal', description: 'carta_otro', discarded: false }
        ]
      };

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce(mockRobarResponse);
      // Mock para pasar turno
      vi.mocked(Api.putData).mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      await waitFor(() => {
        expect(screen.getByAltText('Carta carta1')).toBeInTheDocument();
      });

      // Seleccionar y descartar una carta
      const carta1 = screen.getByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith(`robar/${mockGameId}/${mockPlayer.player_id}`);
      });

      // Las cartas originales deben seguir presentes (la que no se descartó)
      expect(screen.getByAltText('Carta carta2')).toBeInTheDocument();
      expect(screen.queryByAltText('Carta carta_otro')).not.toBeInTheDocument();
    });

    it('debe manejar errores al robar cartas', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock error al robar
      vi.mocked(Api.putData).mockRejectedValueOnce(new Error('Error al robar'));

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      // Seleccionar y descartar una carta
      const carta1 = await screen.findByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Error al intentar terminal el turno:',
          expect.any(Error)
        );
      });

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Funcionalidad de Pasar Turno', () => {
    it('debe llamar a la API de pasar turno después de robar cartas', async () => {
      const mockRobarResponse = {
        player_id: 1,
        new_player_hand: [
          { card_id: 1, card_type: 'normal', description: 'carta1', discarded: false }
        ]
      };

      const mockPasarTurnoResponse = {
        new_turn_player_id: 2
      };

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce(mockRobarResponse);
      // Mock para pasar turno
      vi.mocked(Api.putData).mockResolvedValueOnce(mockPasarTurnoResponse);

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      // Seleccionar y descartar una carta
      const carta1 = await screen.findByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledWith(`pasar_turno/${mockGameId}`);
      });
    });

    it('debe actualizar primerTurno con el nuevo jugador', async () => {
      const mockRobarResponse = {
        player_id: 1,
        new_player_hand: []
      };

      const mockPasarTurnoResponse = {
        new_turn_player_id: 2
      };

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce(mockRobarResponse);
      // Mock para pasar turno
      vi.mocked(Api.putData).mockResolvedValueOnce(mockPasarTurnoResponse);

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      // Seleccionar y descartar una carta
      const carta1 = await screen.findByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(Api.putData).toHaveBeenNthCalledWith(3, `pasar_turno/${mockGameId}`);
      });

      // Verificar que se actualizó el estado (visualmente el botón desaparece)
      await waitFor(() => {
        expect(screen.queryByText('TERMINAR TURNO')).not.toBeInTheDocument();
      });
    });

    it('debe ejecutar ambas llamadas en secuencia correcta', async () => {
      const callOrder: string[] = [];

      vi.mocked(Api.putData).mockImplementation((endpoint: string) => {
        if (endpoint === 'descartar') {
          callOrder.push('descartar');
          return Promise.resolve(undefined);
        } else if (endpoint.includes('robar')) {
          callOrder.push('robar');
          return Promise.resolve({
            player_id: 1,
            new_player_hand: []
          });
        } else if (endpoint.includes('pasar_turno')) {
          callOrder.push('pasar_turno');
          return Promise.resolve({
            new_turn_player_id: 2
          });
        }
        return Promise.resolve({});
      });

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      // Seleccionar y descartar una carta
      const carta1 = await screen.findByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(callOrder).toEqual(['descartar', 'robar', 'pasar_turno']);
      });
    });

    it('debe manejar errores al pasar turno', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce({
        player_id: 1,
        new_player_hand: []
      });
      // Mock error al pasar turno
      vi.mocked(Api.putData).mockRejectedValueOnce(new Error('Error al pasar turno'));

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      // Seleccionar y descartar una carta
      const carta1 = await screen.findByAltText('Carta carta1');
      await userEvent.click(carta1);
      
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Error al intentar terminal el turno:',
          expect.any(Error)
        );
      });

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Integración completa de handleEndTurn', () => {
    it('debe completar el flujo completo de terminar turno correctamente', async () => {
      const mockRobarResponse = {
        player_id: 1,
        new_player_hand: [
          { card_id: 5, card_type: 'normal', description: 'nueva_carta', discarded: false }
        ]
      };

      const mockPasarTurnoResponse = {
        new_turn_player_id: 2
      };

      // Mock para descartar
      vi.mocked(Api.putData).mockResolvedValueOnce(undefined);
      // Mock para robar
      vi.mocked(Api.putData).mockResolvedValueOnce(mockRobarResponse);
      // Mock para pasar turno
      vi.mocked(Api.putData).mockResolvedValueOnce(mockPasarTurnoResponse);

      render(
        <InterfazPartida
          setScreen={mockSetScreen}
          gameId={mockGameId}
          player={mockPlayer}
        />
      );

      // Verificar estado inicial
      await waitFor(() => {
        expect(screen.getByText('ES TU TURNO:')).toBeInTheDocument();
      });

      // Seleccionar una carta
      const carta1 = screen.getByAltText('Carta carta1');
      await userEvent.click(carta1);

      // Descartar la carta seleccionada
      const descartarButton = screen.getByText('DESCARTAR');
      await userEvent.click(descartarButton);

      // Hacer click en terminar turno
      const terminarTurnoButton = await screen.findByText('TERMINAR TURNO');
      await userEvent.click(terminarTurnoButton);

      // Verificar que se llamaron las 3 APIs en orden
      await waitFor(() => {
        expect(Api.putData).toHaveBeenCalledTimes(3);
        expect(Api.putData).toHaveBeenNthCalledWith(1, 'descartar', expect.any(Object));
        expect(Api.putData).toHaveBeenNthCalledWith(2, `robar/${mockGameId}/${mockPlayer.player_id}`);
        expect(Api.putData).toHaveBeenNthCalledWith(3, `pasar_turno/${mockGameId}`);
      });

      // Verificar que las nuevas cartas se muestran
      await waitFor(() => {
        expect(screen.getByAltText('Carta nueva_carta')).toBeInTheDocument();
      });
    });
  });
});

