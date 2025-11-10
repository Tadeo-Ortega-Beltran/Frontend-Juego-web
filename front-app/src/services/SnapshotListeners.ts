// Escucha eventos del WebSocket relevantes para el estado visual y
// actualiza el snapshot persistido en sessionStorage de forma incremental.
// Objetivo: rehidratación robusta tras F5 sin perder pistas visuales.

import { on, off } from "./Websocket";
import { loadSession, mergeSnapshot, saveSession } from "./Session";

type Unsubscribe = () => void;

export const registerSnapshotListeners = (
  opts: { gameId: number; myPlayerID: number }
): Unsubscribe => {
  const { gameId, myPlayerID } = opts;

  // cambio_de_turno: actualiza jugador en turno y, si soy yo, turnoActivo
  const handleCambioDeTurno = (payload: any) => {
    try {
      const turnPlayer = Number(payload?.new_turn_player_id);
      if (Number.isFinite(turnPlayer)) {
        mergeSnapshot({ turn_player_id: turnPlayer });
        if (turnPlayer === myPlayerID) {
          saveSession({ turnoActivo: true, descarteCompleto: false });
        } else {
          saveSession({ turnoActivo: false, descarteCompleto: false });
        }
      }
      // Si backend provee el nuevo orden de turnos
      const order = (payload?.turn_order ?? payload?.turns ?? []) as any[];
      if (Array.isArray(order) && order.length) {
        const normalized =
          typeof order[0] === "number"
            ? (order as number[])
            : order
                .map((t: any) => Number(t?.player_id))
                .filter(Number.isFinite);
        if (normalized.length) mergeSnapshot({ turn_order: normalized });
      }
    } catch {}
  };

  // jugador_descarta: actualiza última carta descartada y pila (acotada)
  const handleJugadorDescarta = (payload: any) => {
    try {
      const discarded = Array.isArray(payload?.discarded_cards)
        ? payload.discarded_cards
        : [];
      if (discarded.length === 0) return;
      const last = discarded[discarded.length - 1];
      const desc = String(last?.description ?? last);

      const s = loadSession();
      const prevPile = Array.isArray(s?.snapshot?.discard_pile)
        ? [...(s.snapshot as any).discard_pile]
        : [];
      const appended = [
        ...prevPile,
        ...discarded.map((c: any) => ({
          description: String(c?.description ?? c),
          player_id: payload?.player_id,
          card_id: Number(c?.card_id ?? 0) || undefined,
        })),
      ];
      const capped = appended.slice(-20); // conservar últimas 20

      mergeSnapshot({
        last_discard_description: desc,
        discard_pile: capped,
      });
    } catch {}
  };

  // set_*: guarda último set jugado
  const handleSetBajado = (payload: any) => {
    try {
      const setCards = payload?.set_cards ?? payload?.cards ?? [];
      if (Array.isArray(setCards)) {
        mergeSnapshot({ last_set: { cards: setCards } });
      }
    } catch {}
  };

  // robar_draft: sincroniza draft cards del snapshot
  const handleRobarDraft = (payload: any) => {
    try {
      if (Number(payload?.game_id) !== Number(gameId)) return;
      const raw = Array.isArray(payload?.draft_cards)
        ? payload.draft_cards
        : [];
      const mapped = raw.map((c: any) => ({
        card_id: Number(c?.card_id),
        card_type: c?.card_type,
        description: String(c?.description ?? c),
        discarded: false,
      }));
      mergeSnapshot({ draft_cards: mapped });
    } catch {}
  };

  // secretos: revelar/ocultar/robar → actualizar mapa por jugador
  const upsertSecrets = (playerId: number, items: any[], revealed?: boolean) => {
    const s = loadSession();
    const prev = (s?.snapshot?.secrets_by_player as Record<string, any[]>) || {};
    const list = Array.isArray(prev[playerId]) ? [...prev[playerId]] : [];

    items.forEach((it) => {
      const sid = Number(it?.secret_id ?? it?.id ?? it);
      const desc = String(it?.description ?? it?.desc ?? "");
      const idx = list.findIndex((x) => Number(x?.secret_id) === sid);
      const next = { secret_id: sid, description: desc, revealed: !!(revealed ?? it?.revealed) };
      if (idx >= 0) list[idx] = { ...list[idx], ...next };
      else list.push(next);
    });

    mergeSnapshot({
      secrets_by_player: { ...prev, [playerId]: list },
    });
  };

  const handleRevelarSecreto = (payload: any) => {
    try {
      const pid = Number(payload?.player_id ?? payload?.target_player_id);
      const items = Array.isArray(payload?.secrets)
        ? payload.secrets
        : [payload?.secret].filter(Boolean);
      if (Number.isFinite(pid) && items.length) upsertSecrets(pid, items, true);
    } catch {}
  };

  const handleOcultarSecreto = (payload: any) => {
    try {
      const pid = Number(payload?.player_id ?? payload?.target_player_id);
      const items = Array.isArray(payload?.secrets)
        ? payload.secrets
        : [payload?.secret].filter(Boolean);
      if (Number.isFinite(pid) && items.length) upsertSecrets(pid, items, false);
    } catch {}
  };

  const handleRobarSecreto = (payload: any) => {
    try {
      const pid = Number(payload?.player_id ?? payload?.target_player_id);
      const items = Array.isArray(payload?.secrets)
        ? payload.secrets
        : [payload?.secret].filter(Boolean);
      if (Number.isFinite(pid) && items.length) upsertSecrets(pid, items, false);
    } catch {}
  };

  // jugador_repone: si provee mano nueva, sincronizar my_cards en snapshot
  const handleJugadorRepone = (payload: any) => {
    try {
      const pid = Number(payload?.player_id);
      if (pid !== myPlayerID) return;
      const hand =
        payload?.new_hand || payload?.player_cards || payload?.cards || [];
      if (Array.isArray(hand)) {
        mergeSnapshot({ my_cards: hand });
      }
    } catch {}
  };

  on("cambio_de_turno", handleCambioDeTurno);
  on("jugador_descarta", handleJugadorDescarta);
  on("set_creado", handleSetBajado);
  on("set_bajado", handleSetBajado);
  on("set_jugado", handleSetBajado);
  on("robar_draft", handleRobarDraft);
  on("revelar_secreto", handleRevelarSecreto);
  on("ocultar_secreto", handleOcultarSecreto);
  on("robar_secreto", handleRobarSecreto);
  on("robar_secreto_evento", handleRobarSecreto);
  on("jugador_repone", handleJugadorRepone);

  return () => {
    off("cambio_de_turno", handleCambioDeTurno);
    off("jugador_descarta", handleJugadorDescarta);
    off("set_creado", handleSetBajado);
    off("set_bajado", handleSetBajado);
    off("set_jugado", handleSetBajado);
    off("robar_draft", handleRobarDraft);
    off("revelar_secreto", handleRevelarSecreto);
    off("ocultar_secreto", handleOcultarSecreto);
    off("robar_secreto", handleRobarSecreto);
    off("robar_secreto_evento", handleRobarSecreto);
    off("jugador_repone", handleJugadorRepone);
  };
};

export default registerSnapshotListeners;
