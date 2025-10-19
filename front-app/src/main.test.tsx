import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { StrictMode } from "react";

// Mock de react-dom/client
const mockRender = vi.fn();
const mockCreateRoot = vi.fn(() => ({
  render: mockRender,
  unmount: vi.fn(),
}));

vi.mock("react-dom/client", () => ({
  createRoot: mockCreateRoot,
}));

// Mock del componente App
vi.mock("./App.tsx", () => ({
  default: () => <div data-testid="app">App Component</div>,
}));

// Mock del CSS (para evitar errores de importación)
vi.mock("./index.css", () => ({}));

describe("main.tsx", () => {
  let rootElement: HTMLElement;

  beforeAll(async () => {
    // Creamos el elemento root en el DOM antes de importar main.tsx
    rootElement = document.createElement("div");
    rootElement.id = "root";
    document.body.appendChild(rootElement);

    // Importamos main.tsx DESPUÉS de crear el elemento root
    // Esto garantiza que se ejecute con nuestros mocks y el elemento root exista
    await import("./main");
  });

  afterAll(() => {
    // Limpiamos el elemento root después de los tests
    if (rootElement && rootElement.parentNode) {
      rootElement.parentNode.removeChild(rootElement);
    }
  });

  it("llama a createRoot con el elemento root del DOM", () => {
    // Verificamos que createRoot fue llamado una vez
    expect(mockCreateRoot).toHaveBeenCalledTimes(1);
    expect(mockCreateRoot).toHaveBeenCalledWith(expect.any(HTMLElement));
  });

  it("renderiza App envuelto en StrictMode", () => {
    // Verificamos que render fue llamado
    expect(mockRender).toHaveBeenCalledTimes(1);
    
    // Verificamos que se llamó con StrictMode
    const renderCall = mockRender.mock.calls[0][0];
    expect(renderCall.type).toBe(StrictMode);
  });

  it("renderiza App como hijo de StrictMode", () => {
    const renderCall = mockRender.mock.calls[0][0];
    const appComponent = renderCall.props.children;
    
    // Verificamos que App está dentro de StrictMode
    expect(appComponent).toBeDefined();
    expect(appComponent.type).toBeDefined();
  });

  it("usa el elemento con id 'root' del documento", () => {
    // Verificamos que createRoot fue llamado con el elemento root correcto
    const callArg = mockCreateRoot.mock.calls[0][0];
    expect(callArg).toBeInstanceOf(HTMLElement);
    expect(callArg.id).toBe('root');
    // Verificamos que es el mismo elemento que creamos
    expect(callArg).toBe(rootElement);
  });
});