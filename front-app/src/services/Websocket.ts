// Tipo de mensaje que viaja por el WebSocket
export type WSMessage = {
  type: string;
  content?: string;
  [key: string]: any;
};

// Interfaz de cliente WebSocket
export type WebSocketClient = {
  connect: () => void;
  send: (message: WSMessage) => void;
  subscribe: (cb: (data: WSMessage) => void) => void;
  unsubscribe: (cb: (data: WSMessage) => void) => void;
  close: () => void;
};

// Fábrica de clientes WebSocket (independientes)
export const createWebSocketClient = (url: string): WebSocketClient => {
  let socket: WebSocket | null = null;
  let listeners: ((data: WSMessage) => void)[] = [];

  const connect = () => {
    if (socket) return; // ya conectado

    socket = new WebSocket(url);

    socket.onopen = () => {
      console.log(`Conectado a ${url}`);
    };

    socket.onmessage = (event: MessageEvent) => {
      try {
        const data: WSMessage = JSON.parse(event.data);
        listeners.forEach((cb) => cb(data));
      } catch (err) {
        console.error("Error parseando mensaje:", err);
      }
    };

    socket.onclose = () => {
      console.log(`Conexión cerrada: ${url}`);
      socket = null;
    };

    socket.onerror = (error) => {
      console.error("Error WebSocket:", error);
    };
  };

  const send = (message: WSMessage) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    } else {
      console.error("WebSocket no conectado:", url);
    }
  };

  const subscribe = (cb: (data: WSMessage) => void) => {
    listeners.push(cb);
  };

  const unsubscribe = (cb: (data: WSMessage) => void) => {
    listeners = listeners.filter((listener) => listener !== cb);
  };

  const close = () => {
    if (socket) {
      socket.close();
      socket = null;
    }
  };

  return { connect, send, subscribe, unsubscribe, close };
};

// =====================
// Instancias específicas
// =====================

// Conexión al lobby
export const listSocket = createWebSocketClient("ws://localhost:8000/ws/partidas");

// Conexión a una partida (se crea por partida)
export const partidaSocket = (gameId: string) =>
  createWebSocketClient(`ws://localhost:8000/ws/partida/${gameId}`);
