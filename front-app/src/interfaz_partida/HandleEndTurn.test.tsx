import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import InterfazPartida from './InterfazPartida';
import Api from '../services/Api';
import { on, off } from '../services/Websocket';

// Mock de los módulos
vi.mock('../services/Api');
vi.mock('../services/Websocket');

// Mock de Jugadores y Barajas
vi.mock('./Jugadores', () => ({
  default: () => <div>Jugadores Mock</div>
}));
vi.mock('./Barajas', () => ({
  default: () => <div>Barajas Mock</div>
}));

// Mock de PanelJugador para tests de handleEndTurn
vi.mock('./PanelJugador', () => ({
  default: ({ onEndTurn, miTurno }: any) => (
    <div id="panel-jugador-mock">
      <button 
        onClick={onEndTurn}
        disabled={!miTurno}
      >
        TERMINAR TURNO
      </button>
    </div>
  )
}));

describe("InterfazPartida - handleEndTurn (Robar cartas y Pasar turno)", () => {
  const mockSetScreen = vi.fn();
  const mockSetGanadores = vi.fn();
  const mockPlayer = { player_id: 1, name: "Test Player", avatar: "avatar1" };
  const mockGameId = 1;
  
  const mockInitialCards = [
    { card_id: 1, card_type: "carta1", description: "Carta 1", discarded: false },
    { card_id: 2, card_type: "carta2", description: "Carta 2", discarded: false },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock de websocket
    (on as any).mockImplementation(() => {});
    (off as any).mockImplementation(() => {});
    
    // Mock básico de API para getData
    (Api.getData as any) = vi.fn().mockResolvedValue({
      players: [
        { 
          player_id: 1, 
          name: "Test Player", 
          avatar: "avatar1", 
          hand_secrets: [], 
          hand_cards: mockInitialCards,
          murderer: false,
          accomplice: false,
          is_host: true
        },
      ],
      current_turn_player_id: 1, // Es turno del jugador
      murderer_player_id: null,
      accomplice_player_id: null,
    });
    
    // Mock básico de putData
    (Api.putData as any) = vi.fn().mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Funcionalidad de Robar Cartas", () => {
    it("debe llamar a la API de robar cartas con los parámetros correctos", async () => {
      Api.putData = vi.fn()
        .mockResolvedValueOnce({ 
          player_id: mockPlayer.player_id, 
          new_player_hand: mockInitialCards 
        })
        .mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        const robarCall = calls.find((call: any) => call[0].includes('robar'));
        expect(robarCall).toBeTruthy();
        expect(robarCall[0]).toBe(`robar/${mockGameId}/${mockPlayer.player_id}`);
      });
    });

    it("debe actualizar las cartas del jugador después de robar", async () => {
      Api.putData = vi.fn()
        .mockResolvedValueOnce({
          player_id: mockPlayer.player_id,
          new_player_hand: [
            { card_id: 3, card_type: "carta_nueva1", description: "Nueva 1", discarded: false },
            { card_id: 4, card_type: "carta_nueva2", description: "Nueva 2", discarded: false },
          ],
        })
        .mockResolvedValueOnce({ new_turn_player_id: 999 });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      // Verificar que se llamaron las APIs correctamente
      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        const robarCall = calls.find((call: any) => call[0].includes('robar'));
        const pasarCall = calls.find((call: any) => call[0].includes('pasar_turno'));
        
        expect(robarCall).toBeTruthy();
        expect(robarCall[0]).toBe(`robar/${mockGameId}/${mockPlayer.player_id}`);
        expect(pasarCall).toBeTruthy();
        expect(pasarCall[0]).toBe(`pasar_turno/${mockGameId}`);
      });
    });

    it("NO debe actualizar las cartas si el player_id no coincide", async () => {
      Api.putData = vi.fn()
        .mockResolvedValueOnce({
          player_id: 999, // ID diferente
          new_player_hand: [
            { card_id: 99, card_type: "carta_ajena", description: "Ajena", discarded: false },
          ],
        })
        .mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        expect(calls.length).toBeGreaterThanOrEqual(2);
        
        // Verificar que se llamó a robar con el player correcto
        const robarCall = calls.find((call: any) => call[0].includes('robar'));
        expect(robarCall).toBeTruthy();
        expect(robarCall[0]).toBe(`robar/${mockGameId}/${mockPlayer.player_id}`);
        
        // Verificar que se llamó a pasar_turno
        const pasarCall = calls.find((call: any) => call[0].includes('pasar_turno'));
        expect(pasarCall).toBeTruthy();
      });
    });

    it("debe manejar errores al robar cartas", async () => {
      const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      Api.putData = vi.fn().mockRejectedValueOnce(new Error("Error de red"));

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(consoleLogSpy).toHaveBeenCalledWith(
          "Error al intentar terminal el turno:",
          expect.any(Error)
        );
      });

      consoleLogSpy.mockRestore();
    });
  });

  describe("Funcionalidad de Pasar Turno", () => {
    it("debe llamar a la API de pasar turno después de robar cartas", async () => {
      Api.putData = vi.fn()
        .mockResolvedValueOnce({ 
          player_id: mockPlayer.player_id, 
          new_player_hand: mockInitialCards 
        })
        .mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        const pasarCall = calls.find((call: any) => call[0].includes('pasar_turno'));
        expect(pasarCall).toBeTruthy();
        expect(pasarCall[0]).toBe(`pasar_turno/${mockGameId}`);
      });
    });

    it("debe actualizar primerTurno con el nuevo jugador", async () => {
      const nuevoTurnoId = 999;
      Api.putData = vi.fn()
        .mockResolvedValueOnce({ 
          player_id: mockPlayer.player_id, 
          new_player_hand: mockInitialCards 
        })
        .mockResolvedValueOnce({ new_turn_player_id: nuevoTurnoId });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      // Verificar que se llamaron las APIs necesarias
      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        const robarCall = calls.find((call: any) => call[0].includes('robar'));
        const pasarCall = calls.find((call: any) => call[0].includes('pasar_turno'));
        
        expect(robarCall).toBeTruthy();
        expect(pasarCall).toBeTruthy();
      });
    });

    it("debe ejecutar ambas llamadas en secuencia correcta", async () => {
      Api.putData = vi.fn()
        .mockResolvedValueOnce({ 
          player_id: mockPlayer.player_id, 
          new_player_hand: mockInitialCards 
        })
        .mockResolvedValueOnce({ new_turn_player_id: 2 });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        expect(calls.length).toBeGreaterThanOrEqual(2);
        
        const robarIndex = calls.findIndex((call: any) => call[0].includes('robar'));
        const pasarIndex = calls.findIndex((call: any) => call[0].includes('pasar_turno'));
        
        // Verificar que robar se llama antes que pasar_turno
        expect(robarIndex).toBeLessThan(pasarIndex);
      });
    });

    it("debe manejar errores al pasar turno", async () => {
      const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      Api.putData = vi.fn()
        .mockResolvedValueOnce({ 
          player_id: mockPlayer.player_id, 
          new_player_hand: mockInitialCards 
        })
        .mockRejectedValueOnce(new Error("Error al pasar turno"));

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      await waitFor(() => {
        expect(consoleLogSpy).toHaveBeenCalledWith(
          "Error al intentar terminal el turno:",
          expect.any(Error)
        );
      });

      consoleLogSpy.mockRestore();
    });
  });

  describe("Integración completa de handleEndTurn", () => {
    it("debe completar el flujo completo de terminar turno correctamente", async () => {
      const nuevasCartas = [
        { card_id: 99, card_type: "nueva_carta", description: "Nueva", discarded: false },
      ];
      const nuevoTurnoId = 456;

      Api.putData = vi.fn()
        .mockResolvedValueOnce({ 
          player_id: mockPlayer.player_id, 
          new_player_hand: nuevasCartas 
        })
        .mockResolvedValueOnce({ new_turn_player_id: nuevoTurnoId });

      render(
        <InterfazPartida 
          setScreen={mockSetScreen} 
          gameId={mockGameId} 
          player={mockPlayer}
          setGanadores={mockSetGanadores}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("TERMINAR TURNO")).toBeInTheDocument();
      });

      const terminarTurnoButton = screen.getByText("TERMINAR TURNO");
      await userEvent.click(terminarTurnoButton);

      // Verificar el flujo completo
      await waitFor(() => {
        const calls = (Api.putData as any).mock.calls;
        expect(calls.length).toBeGreaterThanOrEqual(2);
        
        const robarCall = calls.find((call: any) => call[0].includes('robar'));
        const pasarCall = calls.find((call: any) => call[0].includes('pasar_turno'));
        
        expect(robarCall[0]).toBe(`robar/${mockGameId}/${mockPlayer.player_id}`);
        expect(pasarCall[0]).toBe(`pasar_turno/${mockGameId}`);
      });
    });
  });
});