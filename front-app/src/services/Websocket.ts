let socket: WebSocket | null = null;

// Diccionario de listeners agrupados por evento
let listeners: Record<string, ((datos: any) => void)[]> = {};

export type WSMessage = {
  titulo: string;
  datos?: any;
  [key: string]: any;
};

// Conectar el WebSocket (solo una vez)
export const connectWebSocket = (): void => {
  if (socket) return; // Ya existe una conexión

  socket = new WebSocket("ws://localhost:8000/ws/partidas");

  socket.onopen = () => {
    console.log("Conectado al WebSocket");
  };

  socket.onmessage = (event: MessageEvent) => {
    try {
      const data: WSMessage = JSON.parse(event.data);

      if (data.titulo && listeners[data.titulo]) {
        // Notificar solo a los listeners de ese evento
        listeners[data.titulo].forEach((cb) => cb(data.datos));
      } else {
        console.warn("Evento no manejado:", data);
      }
    } catch (err) {
      console.error("Error parseando mensaje:", err);
    }
  };

  socket.onclose = () => {
    console.log("Conexión WebSocket cerrada");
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
export const on = (evento: string, callback: (datos: any) => void): void => {
  if (!listeners[evento]) {
    listeners[evento] = [];
  }
  listeners[evento].push(callback);
};

// Dejar de escuchar mensajes (ej. al desmontar un componente)
export const off = (evento: string, callback: (datos: any) => void): void => {
  if (!listeners[evento]) return;
  listeners[evento] = listeners[evento].filter((cb) => cb !== callback);

  if (listeners[evento].length === 0) {
    delete listeners[evento];
  }
};

export { socket }; // solo para test

// Utilidad solo para tests: reinicia el estado interno del módulo
export const __resetForTests = () => {
  socket = null;
  listeners = {};
};
