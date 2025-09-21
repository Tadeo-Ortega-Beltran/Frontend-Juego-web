let socket: WebSocket | null = null;

// Lista de callbacks registrados por los componentes
let listeners: ((data: WSMessage) => void)[] = [];

export type WSMessage = {
  type: string;
  content?: string;
  [key: string]: any;
};

// Conectar el WebSocket (solo una vez)
export const connectWebSocket = (): void => {
  if (socket) return; // Ya existe una conexión

  socket = new WebSocket("ws://localhost:8000/ws");

  socket.onopen = () => {
    console.log("Conectado al WebSocket");
  };

  socket.onmessage = (event: MessageEvent) => {
    try {
      const data: WSMessage = JSON.parse(event.data);
      // Notificar a todos los que están escuchando
      listeners.forEach((cb) => cb(data));
    } catch (err) {
      console.error("Error parseando mensaje:", err);
    }
  };

  socket.onclose = () => {
    console.log("⚠️ Conexión WebSocket cerrada");
    socket = null;
  };

  socket.onerror = (error) => {
    console.error("Error WebSocket:", error);
  };
};

// Enviar mensaje al backend
export const sendWebSocketMessage = (message: WSMessage): void => {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  } else {
    console.error("⚠️ WebSocket no está conectado");
  }
};

// Permitir que un componente escuche mensajes
export const subscribe = (callback: (data: WSMessage) => void): void => {
  listeners.push(callback);
};

// Dejar de escuchar mensajes (ej. al desmontar un componente)
export const unsubscribe = (callback: (data: WSMessage) => void): void => {
  listeners = listeners.filter((cb) => cb !== callback);
};
