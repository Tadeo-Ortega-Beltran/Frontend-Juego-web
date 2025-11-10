// Utilidad para persistir datos necesarios para reconexión
// Se usa sessionStorage para sobrevivir a F5 en la MISMA pestaña, sin compartir estado entre pestañas.

export interface PersistedSession {
  gameId?: number;
  playerId?: number;
  playerName?: string;
  playerAvatar?: string;
  wsId?: string; // Último ws_id asignado (solo informativo, se reemplaza tras reconexión)
  screen?: string; // Pantalla actual (homepage | lobby | interfaz_partida | victory | asesinoRevelado ...)
  // Estado de partida para restaurar acciones pendientes
  turnoActivo?: boolean; // miTurno
  descarteCompleto?: boolean; // si ya descartó/jugó y debe terminar turno
  accionPendiente?: string | null; // identificador de acción (elegir_jugador_set, elegir_secreto_set, elegir_set, elegir_cartas, evento_jugado,...)
  accionData?: any; // payload mínimo para reabrir modal (sets, secrets, etc.)
  eventoCartaId?: number | null; // carta de evento en curso
  showAshesModal?: boolean; // modal de Look into the Ashes
  ashesCards?: any[]; // cartas para elegir
  snapshot?: any; // snapshot completo de estado de partida (reconnect_state.game.snapshot)
  // Extras visuales rápidos
  lastDiscardCard?: number | string; // última carta del descarte para Barajas
}

const KEY = "murder_mystery_session";

export const loadSession = (): PersistedSession => {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedSession;
  } catch (e) {
    console.warn("No se pudo cargar sesión persistida", e);
    return {};
  }
};

export const saveSession = (patch: PersistedSession): void => {
  if (typeof window === "undefined") return;
  try {
    const current = loadSession();
    const merged = { ...current, ...patch };
    sessionStorage.setItem(KEY, JSON.stringify(merged));
  } catch (e) {
    console.warn("No se pudo guardar sesión", e);
  }
};

export const clearSession = (): void => {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {
    console.warn("No se pudo limpiar sesión", e);
  }
};

// Helper específico para flujo de creación/unión de partida
export const persistGameAndPlayer = (gameId: number, player: { player_id: number; name: string; avatar: string; }) => {
  saveSession({
    gameId,
    playerId: player.player_id,
    playerName: player.name,
    playerAvatar: player.avatar,
  });
};

export const persistScreen = (screen: string) => saveSession({ screen });
export const persistWsId = (wsId: string) => saveSession({ wsId });

// Fusiona un "snapshot" parcial dentro del snapshot existente en sesión
export const mergeSnapshot = (patch: any): void => {
  if (typeof window === "undefined") return;
  try {
    const current = loadSession();
    const prevSnap = current.snapshot || {};
    // Merge superficial; para estructuras acumulativas (discard_pile, players, secrets_by_player)
    // se recomienda que el caller prepare patch ya normalizado.
    const nextSnap = { ...prevSnap, ...patch };
    saveSession({ snapshot: nextSnap });
  } catch (e) {
    console.warn("No se pudo fusionar snapshot", e);
  }
};
