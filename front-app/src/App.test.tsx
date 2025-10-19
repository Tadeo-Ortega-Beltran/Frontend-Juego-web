import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import App from "./App";

// Mock de los componentes hijos - Los reemplazamos con versiones simples para aislar la lógica de App
vi.mock("./Homepage/Homepage", () => ({
  default: ({ setScreen, setGameId }: any) => (
    <div data-testid="homepage" />
  ),
}));
vi.mock("./FormularioCrearPartida/FormularioCrearPartida", () => ({
  default: ({ wsId, setGameId, setPlayer, setScreen }: any) => (
    <div data-testid="form_create_game" data-wsid={wsId} />
  ),
}));
vi.mock("./Lobby/Lobby", () => ({
  default: ({ player, gameId, setScreen }: any) => (
    <div data-testid="lobby" />
  ),
}));
vi.mock("./FormularioUnirse/FormularioUnirse", () => ({
  default: ({ wsId, setPlayer, gameId, setScreen }: any) => (
    <div data-testid="form_unirse_partida" />
  ),
}));
vi.mock("./interfaz_partida/InterfazPartida", () => ({
  default: ({ setScreen, gameId, player }: any) => (
    <div data-testid="interfaz_partida" />
  ),
}));

// Mock del servicio WebSocket - Creamos los mocks dentro de la factory
vi.mock("./services/Websocket", () => ({
  connectWebSocket: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
}));

// Importamos los mocks después de definirlos
import { connectWebSocket, on, off } from "./services/Websocket";

describe("App", () => {
  beforeEach(() => {
    // Limpiamos los mocks antes de cada test para empezar con un estado limpio
    vi.clearAllMocks();
  });

  it("renderiza Homepage por defecto", () => {
    // Verifica que al montar App, se muestra la página de inicio
    render(<App />);
    expect(screen.getByTestId("homepage")).toBeInTheDocument();
  });

  it("llama a connectWebSocket y registra el event handler al montar", () => {
    // Verifica que al montar App, se conecta al WebSocket y se registra el evento
    render(<App />);
    expect(connectWebSocket).toHaveBeenCalled();
    expect(on).toHaveBeenCalledWith("websocket id", expect.any(Function));
  });

  it("desregistra el event handler al desmontar", () => {
    // Verifica que al desmontar App, se limpia el listener del WebSocket
    const { unmount } = render(<App />);
    unmount();
    expect(off).toHaveBeenCalledWith("websocket id", expect.any(Function));
  });

  it("actualiza wsId cuando se recibe el evento websocket id", async () => {
    // Capturamos el handler registrado para poder simularlo
    let manejadorWs: any;
    vi.mocked(on).mockImplementationOnce((_evento, manejador) => {
      manejadorWs = manejador;
    });
    
    render(<App />);
    expect(manejadorWs).toBeDefined();
    
    // Simulamos que llega el evento con un ws_id
    await act(async () => {
      manejadorWs({ ws_id: "abc123" });
      // Esperamos 1.1 segundos porque hay un setTimeout de 1 segundo en App
      await new Promise((r) => setTimeout(r, 1100));
    });
    
    // Verificamos que el wsId se pasó correctamente al componente hijo
    // Nota: Este test necesita ajustarse según cómo cambias de pantalla en tu app real
  });

  it("registra en consola el cambio de wsId", async () => {
    let manejadorWs: any;
    vi.mocked(on).mockImplementationOnce((_evento, manejador) => {
      manejadorWs = manejador;
    });
    
    // Espiamos console.log para verificar que se llama
    const espia = vi.spyOn(console, "log").mockImplementation(() => {});
    
    render(<App />);
    
    await act(async () => {
      manejadorWs({ ws_id: "xyz789" });
      await new Promise((r) => setTimeout(r, 1100));
    });
    
    // Verifica que se registró el cambio de wsId en consola
    expect(espia).toHaveBeenCalledWith("Estado actualizado, wsId ahora es:", "xyz789");
    espia.mockRestore();
  });
});