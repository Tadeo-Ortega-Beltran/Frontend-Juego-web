import { useState, useEffect, useMemo } from "react";
import { connectWebSocket, on, off } from "../services/Websocket";
// Asumimos que InterfazPartida está en la carpeta superior
import type { Player, Secret } from "./InterfazPartida";
import type { DetectiveSetInfo } from "./InterfazPartida";
import "./Jugadores.css"; // Asegúrate que este CSS se importa

// --- LÓGICA DEL TIMER MOVIDA AQUÍ ---
interface TimerUpdatePayload {
  game_id: number;
  current_turn_player_id: number;
  total_seconds: number; // Necesitamos el total para calcular el %
  remaining_seconds: number;
  event_active: string | null;
  waiting_event: boolean;
}
// --- FIN LÓGICA TIMER ---

const MAX_PLAYERS = 6;

const asBool = (v: any) =>
  v === true || Number(v) === 1 || String(v).toLowerCase() === "true";

interface Notification {
  id: number;
  playerName: string;
  secretDescription: string;
  type: "revelar" | "ocultar" | "info"; // Añadido tipo 'info' para el timer
}

function Jugadores({
  players = [],
  setPlayers = (() => {}) as React.Dispatch<React.SetStateAction<Player[]>>,
  myPlayerID,
  detectiveSetsByPlayer,
  setDetectiveSetsByPlayer,
  asesino = null,
  complice = null,
  primerTurno = null,
  mySecrets = [],
  setMySecrets: _setMySecrets = (() => {}) as React.Dispatch<
    React.SetStateAction<Secret[]>
  >,
  turnos = [],
}: {
  players?: Player[];
  setPlayers?: React.Dispatch<React.SetStateAction<Player[]>>;
  myPlayerID: number;
  detectiveSetsByPlayer: Record<number, DetectiveSetInfo[]>;
  setDetectiveSetsByPlayer: React.Dispatch<
    React.SetStateAction<Record<number, DetectiveSetInfo[]>>
  >;
  asesino?: number | null;
  complice?: number | null;
  primerTurno?: number | null;
  mySecrets?: Secret[];
  setMySecrets?: React.Dispatch<React.SetStateAction<Secret[]>>;
  turnos?: number[];
}) {
  // --- LÓGICA DEL TIMER ---
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [totalSeconds, setTotalSeconds] = useState<number>(60); // Default 60s
  const [currentTurnPlayerId, setCurrentTurnPlayerId] = useState<number | null>(
    null,
  );
  // --- ESTADO PARA NOTIFICACIÓN DE TURNO PERDIDO ---
  const [turnoPerdidoNotificado, setTurnoPerdidoNotificado] =
    useState<boolean>(false);
  // --- FIN LÓGICA TIMER ---

  const [turnoActual, setTurnoActual] = useState<number | null>(primerTurno);
  const [notification, setNotification] = useState<Notification | null>(null);

  // Ordena y completa los slots según "turnos"
  const slots: (Player | null)[] = useMemo(() => {
    const orderIds: number[] =
      Array.isArray(turnos) && turnos.length
        ? turnos.map(Number).filter(Number.isFinite)
        : players.map((p) => Number(p.player_id)).filter(Number.isFinite);

    const seen = new Set<number>();
    const ordered: (Player | null)[] = [];

    // Primero, en el orden provisto por "turnos"
    for (const id of orderIds) {
      const p = players.find((pl) => Number(pl.player_id) === id);
      const pid = p ? Number(p.player_id) : NaN;
      if (p && Number.isFinite(pid) && !seen.has(pid)) {
        ordered.push(p);
        seen.add(pid);
      }
    }
    // Luego, cualquier jugador que no estuvo en "turnos"
    for (const p of players) {
      const pid = Number(p.player_id);
      if (Number.isFinite(pid) && !seen.has(pid)) {
        ordered.push(p);
        seen.add(pid);
      }
    }
    // Relleno hasta MAX_PLAYERS
    while (ordered.length < MAX_PLAYERS) ordered.push(null);
    return ordered.slice(0, MAX_PLAYERS);
  }, [players, turnos]);

  useEffect(() => {
    setTurnoActual(primerTurno);
  }, [primerTurno]);

  // Si cambia el orden de turnos, toma el primero como turno actual (opcional)
  useEffect(() => {
    if (turnos?.length) setTurnoActual(Number(turnos[0]));
  }, [turnos]);

  const showNotification = (
    playerName: string,
    secretDescription: string,
    type: "revelar" | "ocultar" | "info",
  ) => {
    const id = Date.now();

    setNotification({ id, playerName, secretDescription, type });

    // Remover la notificación después de 4 segundos
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // --- EFECTO PARA NOTIFICACIÓN DE TURNO PERDIDO ---
  useEffect(() => {
    // Solo mostrar la notificación si:
    // 1. El tiempo llegó a 0
    // 2. El turno actual es MÍO (myPlayerID)
    // 3. Aún no he sido notificado
    if (
      remainingSeconds <= 0 &&
      currentTurnPlayerId === myPlayerID &&
      turnoActual === myPlayerID &&
      !turnoPerdidoNotificado
    ) {
      showNotification(
        "Sistema", // El "jugador" es el sistema
        "", // No hay secreto, es una info
        "info", // Usamos el nuevo tipo 'info'
      );
      setTurnoPerdidoNotificado(true); // Marcamos como notificado para evitar repeticiones
    }
  }, [
    remainingSeconds,
    currentTurnPlayerId,
    turnoActual,
    myPlayerID,
    turnoPerdidoNotificado,
  ]);
  // --- FIN EFECTO NOTIFICACIÓN ---

  // --- USE EFFECT PRINCIPAL PARA WEBSOCKETS ---
  useEffect(() => {
    connectWebSocket(); // Asegura la conexión

    // --- LÓGICA DEL TIMER MOVIDA AQUÍ ---
    const handleTimerUpdate = (payload: TimerUpdatePayload) => {
      // Actualiza el timer para TODOS
      setRemainingSeconds(payload.remaining_seconds);
      setTotalSeconds(payload.total_seconds || 60); // Fallback por si total_seconds no viene
      setCurrentTurnPlayerId(payload.current_turn_player_id); // Guardamos quién tiene el turno según el timer
    };
    // --- FIN LÓGICA TIMER ---

    // Listener: set_creado (nuevo set de detective)
    const handleSetCreado = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const playerId = Number(datos?.player_id);
      const setId = Number(datos?.set_id);

      if (!Number.isFinite(playerId) || !Number.isFinite(setId)) return;

      // Tomamos SOLO descriptions de las cartas del set
      const setCards = Array.isArray(datos?.set_cards) ? datos.set_cards : [];
      const images: string[] = setCards
        .map((c: any) => String(c?.description ?? "").trim())
        .filter((d: string) => d.length > 0);

      setDetectiveSetsByPlayer((prev) => {
        const current = prev[playerId] ?? [];
        const exists = current.some((s) => s.setId === setId);
        const nextSet: DetectiveSetInfo = { setId, images };
        return {
          ...prev,
          [playerId]: exists
            ? current.map((s) => (s.setId === setId ? nextSet : s))
            : [...current, nextSet],
        };
      });
    };

    // Handler para SET robado (cambio de dueño)
    const handleSetRobado = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const setId = Number(datos?.set_id);
      const fromId = Number(datos?.original_owner);
      const toId = Number(datos?.new_owner);

      if (!Number.isFinite(setId) || !Number.isFinite(toId)) return;

      setDetectiveSetsByPlayer((prev) => {
        // Intenta tomar el dueño original del payload; si no estuviera, buscar en todo el mapa
        let ownerId = Number.isFinite(fromId) ? fromId : NaN;
        let moved: { setId: number; images: string[] } | undefined;

        if (Number.isFinite(ownerId)) {
          moved = (prev[ownerId] ?? []).find((s) => s.setId === setId);
        }
        if (!moved) {
          for (const [pidStr, arr] of Object.entries(prev)) {
            const found = (arr as { setId: number; images: string[] }[]).find(
              (s) => s.setId === setId,
            );
            if (found) {
              moved = found;
              ownerId = Number(pidStr);
              break;
            }
          }
        }

        if (!moved || !Number.isFinite(ownerId)) {
          // No se encontró el set para mover o no hay dueño válido
          return prev;
        }

        const fromArr = (prev[ownerId] ?? []).filter((s) => s.setId !== setId);
        const toArr = (prev[toId] ?? []).filter((s) => s.setId !== setId);

        return {
          ...prev,
          [ownerId]: fromArr,
          [toId]: [...toArr, moved],
        };
      });
    };

    // Cambio de turno
    const handleCambioDeTurno = (payload: {
      game_id: string;
      player_id: number;
    }) => {
      if (payload && payload.player_id !== undefined) {
        const newTurnPlayerId = Number(payload.player_id);
        setTurnoActual(newTurnPlayerId);

        // --- LÓGICA DEL TIMER ---
        // Resetea el timer CADA vez que cambia el turno
        setRemainingSeconds(0);
        setTotalSeconds(60); // Resetea al default
        setCurrentTurnPlayerId(newTurnPlayerId); // Actualiza quién tiene el turno
        setTurnoPerdidoNotificado(false); // Resetea el flag de notificación
        // --- FIN LÓGICA TIMER ---
      }
    };

    // Handler para REVELAR secreto
    const handleRevelarSecreto = (payload: any) => {
      console.log("datos: ", payload);
      const datos = payload?.datos ?? payload;
      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);
      const revealed = asBool(datos?.secreto_revelado);

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId)) return;

      // 1) Actualiza el estado de players (otros slots)
      setPlayers((prevPlayers) =>
        prevPlayers.map((player) => {
          if (Number(player.player_id) !== targetId) return player;

          const updatedSecrets = (player.player_secrets || []).map((s) =>
            Number(s.secret_id) === secretId ? { ...s, revelado: revealed } : s,
          );

          const sUpd = updatedSecrets.find(
            (s) => Number(s.secret_id) === secretId,
          );
          if (sUpd) {
            showNotification(
              player.player_name,
              String(sUpd.description ?? ""),
              "revelar",
            );
          }
          return { ...player, player_secrets: updatedSecrets };
        }),
      );

      // 2) Si soy yo, sincroniza también mis secretos propios (overlay REVELADO/OCULTO)
      if (targetId === Number(myPlayerID)) {
        _setMySecrets((prev) =>
          prev.map((s) =>
            Number(s.secret_id) === secretId ? { ...s, revelado: true } : s,
          ),
        );
      }
    };

    // Handler para OCULTAR secreto
    const handleOcultarSecreto = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const targetId = Number(datos?.target_player_id);
      const secretId = Number(datos?.secret_id);
      // esperado false/0/"false"

      if (!Number.isFinite(targetId) || !Number.isFinite(secretId)) return;

      setPlayers((prevPlayers) =>
        prevPlayers.map((player) => {
          if (Number(player.player_id) !== targetId) return player;

          const updatedSecrets = (player.player_secrets || []).map((s) =>
            Number(s.secret_id) === secretId ? { ...s, revelado: false } : s,
          );

          const sUpd = updatedSecrets.find(
            (s) => Number(s.secret_id) === secretId,
          );
          if (sUpd) {
            showNotification(
              player.player_name,
              String(sUpd.description ?? ""),
              "ocultar",
            );
          }
          return { ...player, player_secrets: updatedSecrets };
        }),
      );

      if (targetId === Number(myPlayerID)) {
        _setMySecrets((prev) =>
          prev.map((s) =>
            Number(s.secret_id) === secretId ? { ...s, revelado: false } : s,
          ),
        );
      }
    };

    // Handler para robar_secreto_evento
    const handleRobarSecretoEV = (data) => {
      console.log("Evento robar_secreto_evento recibido:", data);

      const secretsUpdate = data.secrets;

      if (!secretsUpdate) {
        console.error("No se encontraron secretos en el evento", data);
        return;
      }

      console.log("Secretos a actualizar:", secretsUpdate);

      // Mapa para almacenar las descripciones encontradas
      const secretDescriptionsMap = new Map<
        number,
        { description: string; card_type: string }
      >();

      setPlayers((prevPlayers) => {
        // Recolectar descripciones de prevPlayers DENTRO del closure
        prevPlayers.forEach((player) => {
          player.player_secrets?.forEach((secret) => {
            if (
              !secretDescriptionsMap.has(secret.secret_id) &&
              secret.description
            ) {
              secretDescriptionsMap.set(secret.secret_id, {
                description: secret.description,
                card_type: secret.card_type || "secret",
              });
            }
          });
        });

        return prevPlayers.map((player) => {
          const newSecretsFromBackend = secretsUpdate.filter(
            (s) => s.player_id === player.player_id,
          );

          if (newSecretsFromBackend.length === 0) {
            // Este jugador ya no tiene secretos según el backend
            return { ...player, player_secrets: [] };
          }

          const updatedSecrets = newSecretsFromBackend.map((backendSecret) => {
            // 1. Buscar el secreto existente en el estado actual del jugador
            const existingSecret = player.player_secrets.find(
              (s) => s.secret_id === backendSecret.secret_id,
            );

            if (existingSecret) {
              // 2. Si existe, solo actualizar 'revelado'
              return {
                ...existingSecret,
                player_id: backendSecret.player_id, // Aseguramos owner
                revelado: backendSecret.revealed,
              };
            } else {
              // 3. Si no existe (fue robado), buscar su info en el mapa
              const secretInfo = secretDescriptionsMap.get(
                backendSecret.secret_id,
              );

              return {
                secret_id: backendSecret.secret_id,
                card_type: secretInfo?.card_type || "secret",
                description: secretInfo?.description || "", // Usar info o ""
                player_id: backendSecret.player_id,
                revelado: backendSecret.revealed,
              };
            }
          });

          console.log(
            `Jugador ${player.player_name} (ID: ${player.player_id}) secretos actualizados:`,
            updatedSecrets,
          );

          return { ...player, player_secrets: updatedSecrets };
        });
      });

      // Actualizar mySecrets
      _setMySecrets((prevMySecrets) => {
        // Recolectar descripciones de prevMySecrets también
        prevMySecrets.forEach((secret) => {
          if (
            !secretDescriptionsMap.has(secret.secret_id) &&
            secret.description
          ) {
            secretDescriptionsMap.set(secret.secret_id, {
              description: secret.description,
              card_type: secret.card_type || "secret",
            });
          }
        });

        const mySecretsFromBackend = secretsUpdate.filter(
          (s) => s.player_id === myPlayerID,
        );

        if (mySecretsFromBackend.length === 0) {
          return [];
        }

        return mySecretsFromBackend.map((backendSecret) => {
          const existingSecret = prevMySecrets.find(
            (s) => s.secret_id === backendSecret.secret_id,
          );

          if (existingSecret) {
            return {
              ...existingSecret,
              player_id: backendSecret.player_id,
              revelado: backendSecret.revealed,
            };
          } else {
            const secretInfo = secretDescriptionsMap.get(
              backendSecret.secret_id,
            );

            return {
              secret_id: backendSecret.secret_id,
              card_type: secretInfo?.card_type || "secret",
              description: secretInfo?.description || "",
              player_id: backendSecret.player_id,
              revelado: backendSecret.revealed,
            };
          }
        });
      });
    };

    // Handler para robar_secreto
    const handleRobarSecreto = (data) => {
      const { from_player_id, to_player_id, secret_id, secreto_revelado } =
        data;

      // Variable para almacenar la descripción encontrada
      let foundDescription = "";
      let foundCardType = "secret";

      setPlayers((prevPlayers) => {
        // Buscar la descripción dentro del closure donde tenemos prevPlayers actualizado
        const fromPlayer = prevPlayers.find(
          (p) => p.player_id === from_player_id,
        );
        if (fromPlayer) {
          const secret = fromPlayer.player_secrets?.find(
            (s) => s.secret_id === secret_id,
          );
          if (secret?.description) {
            foundDescription = secret.description;
            foundCardType = secret.card_type || "secret";
          }
        }

        return prevPlayers.map((player) => {
          // 1. Quitar secreto del jugador 'from'
          if (player.player_id === from_player_id) {
            const updatedSecrets = player.player_secrets.filter(
              (secret) => secret.secret_id !== secret_id,
            );
            return { ...player, player_secrets: updatedSecrets };
          }

          // 2. Añadir secreto al jugador 'to'
          if (player.player_id === to_player_id) {
            const secretExists = player.player_secrets.some(
              (secret) => secret.secret_id === secret_id,
            );

            // Si ya lo tenía (caso raro), solo actualiza 'revelado'
            if (secretExists) {
              const updatedSecrets = player.player_secrets.map((secret) =>
                secret.secret_id === secret_id
                  ? { ...secret, revelado: secreto_revelado }
                  : secret,
              );
              return { ...player, player_secrets: updatedSecrets };
            }

            // Si es nuevo, añadirlo
            const newSecret = {
              secret_id: secret_id,
              card_type: foundCardType,
              description: foundDescription,
              revelado: secreto_revelado,
            };

            // Notificar solo si encontramos la descripción
            if (foundDescription) {
              showNotification(player.player_name, foundDescription, "revelar");
            }

            return {
              ...player,
              player_secrets: [...player.player_secrets, newSecret],
            };
          }

          // 3. Los demás jugadores no cambian
          return player;
        });
      });

      // Actualizar mySecrets (estado local para mi slot)
      _setMySecrets((prevMySecrets) => {
        // Si yo pierdo el secreto
        if (from_player_id === myPlayerID) {
          // Si soy yo quien pierde, buscar en prevMySecrets
          if (!foundDescription) {
            const mySecret = prevMySecrets.find(
              (s) => s.secret_id === secret_id,
            );
            if (mySecret?.description) {
              foundDescription = mySecret.description;
              foundCardType = mySecret.card_type || "secret";
            }
          }
          return prevMySecrets.filter(
            (secret) => secret.secret_id !== secret_id,
          );
        }

        // Si yo recibo el secreto
        if (to_player_id === myPlayerID) {
          const secretExists = prevMySecrets.some(
            (secret) => secret.secret_id === secret_id,
          );

          if (secretExists) {
            return prevMySecrets.map((secret) =>
              secret.secret_id === secret_id
                ? { ...secret, revelado: secreto_revelado }
                : secret,
            );
          }

          // Si soy yo quien recibe pero no encontramos descripción en players,
          // buscar en prevMySecrets (caso edge donde ya lo tenía)
          if (!foundDescription) {
            const myExistingSecret = prevMySecrets.find(
              (s) => s.secret_id === secret_id,
            );
            if (myExistingSecret?.description) {
              foundDescription = myExistingSecret.description;
              foundCardType = myExistingSecret.card_type || "secret";
            }
          }

          const newSecret: Secret = {
            secret_id: secret_id,
            card_type: foundCardType,
            description: foundDescription,
            revelado: secreto_revelado,
          };

          return [...prevMySecrets, newSecret];
        }

        // Si no soy ni 'from' ni 'to', mi mano no cambia
        return prevMySecrets;
      });
    };

    const handleSetDevuelto = (payload: any) => {
      const datos = payload?.datos ?? payload;
      const setId = Number(datos?.set_id);

      if (!Number.isFinite(setId)) return;

      setDetectiveSetsByPlayer((prev) => {
        const newState = structuredClone(prev);

        for (const playerId of Object.keys(newState)) {
          newState[playerId] = newState[playerId].filter(
            (setInfo) => setInfo.setId !== setId
          );
        }

        console.log("✅ Estado después de borrar el set:", newState);
        return newState;
      });
    };

    // Handler para set_actualizado (movido de otro useEffect)
    const handleSetActualizadoWS = (data) => {
      const payload = data.datos ?? data;
      console.log("WS set_actualizado payload:", payload); // <-- LOG para debug
      const { owner_player_id, set_id, set_cards } = payload;
      setDetectiveSetsByPlayer((prev) => {
        const sets = prev[owner_player_id] ?? [];
        const exists = sets.some((set) => set.setId === set_id);
        const updatedSet = {
          setId: set_id,
          images: set_cards.map((card) => String(card.description)),
        };
        const updatedSets = exists
          ? sets.map((set) => (set.setId === set_id ? updatedSet : set))
          : [...sets, updatedSet];
        return {
          ...prev,
          [owner_player_id]: updatedSets,
        };
      });
    };

    // --- SUSCRIPCIONES A WEBSOCKETS ---
    on("timer_update", handleTimerUpdate); // TIMER
    on("cambio_de_turno", handleCambioDeTurno);
    on("set_creado", handleSetCreado);
    on("revelar_secreto", handleRevelarSecreto);
    on("ocultar_secreto", handleOcultarSecreto);
    on("robar_secreto_evento", handleRobarSecretoEV);
    on("robar_secreto", handleRobarSecreto);
    on("set_robado", handleSetRobado);
    on("set_actualizado", handleSetActualizadoWS);
    on("set_devuelto", handleSetDevuelto);

    return () => {
      // --- LIMPIEZA DE WEBSOCKETS ---
      off("timer_update", handleTimerUpdate); // TIMER
      off("cambio_de_turno", handleCambioDeTurno);
      off("set_creado", handleSetCreado);
      off("revelar_secreto", handleRevelarSecreto);
      off("ocultar_secreto", handleOcultarSecreto);
      off("robar_secreto_evento", handleRobarSecretoEV);
      off("robar_secreto", handleRobarSecreto);
      off("set_robado", handleSetRobado);
      off("set_devuelto", handleSetDevuelto);
      off("set_actualizado", handleSetActualizadoWS);
    };
  }, [setPlayers, setDetectiveSetsByPlayer, _setMySecrets, myPlayerID]); // Dependencias del useEffect principal

  // --- LÓGICA DE RENDER DEL TIMER ---
  const getTimerClass = (): string => {
    if (remainingSeconds <= 10) return "timer-critical";
    if (remainingSeconds <= 30) return "timer-warning";
    return "timer-normal";
  };
  // Aseguramos que el total nunca sea 0 para evitar división por 0
  const timerPercentage =
    totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 0;
  // --- FIN LÓGICA RENDER TIMER ---

  return (
    <>
      {notification && (
        <>
          <div
            className="notification-overlay"
            onClick={() => setNotification(null)}
            role="presentation"
          />
          <div
            className={`notification-popup notification-popup-${notification.type}`}
          >
            {/* --- LÓGICA DE NOTIFICACIÓN DE TURNO PERDIDO --- */}
            {notification.type === "info" ? (
              <div className="notification-popup-content">
                <div className="notification-popup-text">
                  <h2>¡Tiempo Agotado!</h2>
                  <p className="notification-popup-player">
                    Perdiste tu turno.
                  </p>
                </div>
              </div>
            ) : (
              // --- LÓGICA DE NOTIFICACIÓN EXISTENTE (REVELAR/OCULTAR) ---
              <div className="notification-popup-content">
                <img
                  src={`/cartas/${notification.secretDescription}.png`}
                  alt={notification.secretDescription}
                  className="notification-popup-img"
                  // Fallback por si la imagen del secreto no carga
                  onError={(e) => {
                    e.currentTarget.src = "/cartas/back.png";
                  }}
                />
                <div className="notification-popup-text">
                  <h2>
                    {notification.type === "revelar"
                      ? "Secreto Revelado"
                      : "Secreto Ocultado"}
                  </h2>
                  <p className="notification-popup-player">
                    Jugador: <strong>{notification.playerName}</strong>
                  </p>
                </div>
              </div>
            )}

            <button
              className="notification-close-btn"
              onClick={() => setNotification(null)}
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </>
      )}

      <div id="jugadores" className="jugadores-grid">
        {slots.map((player, i) => (
          <div
            key={player ? `player_${player.player_name}_${i}` : `empty_${i}`}
            id={`player_${i}`}
            data-testid={`player-slot-${i}`}
            className={
              `jugador` +
              (player ? "" : " jugador-vacio") +
              (player && Number(player.player_id) === Number(turnoActual)
                ? " jugador-turno"
                : "") +
              (player && player.player_id === myPlayerID ? " jugador-yo" : "") +
              ((myPlayerID === asesino || myPlayerID === complice) &&
              player &&
              (player.player_id === asesino || player.player_id === complice)
                ? " jugador_asesino_complice"
                : "")
            }
          >
            {player && (
              <>
                {/* --- CONTENEDOR FLEX PARA AVATAR Y (NOMBRE + BARRA) --- */}
                <div className="tag-y-avatar">
                  <img
                    className="jugador-avatar"
                    src={`${player.player_avatar}`}
                    alt={`Avatar de ${player.player_name}`}
                  />
                  {/* --- NUEVO CONTENEDOR PARA APILAR NOMBRE Y BARRA --- */}
                  <div className="jugador-name-and-timer">
                    <p className="jugador-nick">
                      {player.player_name}{" "}
                      {player.player_id === myPlayerID && (
                        <span className="you-tag">(YOU)</span>
                      )}
                    </p>

                    {/* --- BARRA DE TIMER RENDERIZADA AQUÍ --- */}
                    {/* Mostrar la barra en CUALQUIER jugador que tenga el turno actual */}
                    {player.player_id === turnoActual &&
                      remainingSeconds > 0 && (
                        <div
                          className={`timer-bar-container ${getTimerClass()}`}
                        >
                          <div
                            className="timer-bar-fill"
                            style={{ width: `${timerPercentage}%` }}
                          />
                        </div>
                      )}
                    {/* --- FIN BARRA DE TIMER --- */}
                  </div>
                </div>

                {player.player_id === myPlayerID && (
                  <div id="secretos">
                    {mySecrets.map((secret) => {
                      const isRev = !!secret.revelado;
                      return (
                        <div
                          key={secret.secret_id}
                          className={`secreto-propio ${isRev ? "revelado" : "oculto"}`}
                        >
                          <img
                            src={`/cartas/${secret.description}.png`}
                            alt={`Secreto ${secret.description}`}
                            className={`carta_secreto${[3, 4].includes(Number(secret.description)) ? " asesino_complice" : ""}`}
                            onError={(e) => {
                              e.currentTarget.src = "/cartas/back.png";
                            }}
                          />
                          <p
                            className={`secret-status ${isRev ? "revelado" : "oculto"}`}
                            aria-label={
                              isRev ? "Secreto revelado" : "Secreto oculto"
                            }
                          >
                            {isRev ? "👁" : "🛇"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
                {player.player_id !== myPlayerID && (
                  <div className="secretos_jugadores">
                    {(player.player_secrets || []).map((secret) => (
                      <img
                        id={`secreto_jugadores_${secret.secret_id}`}
                        key={secret.secret_id}
                        className={`secreto_jugadores`}
                        src={
                          secret.revelado
                            ? `/cartas/${secret.description}.png`
                            : `/cartas/5.png`
                        }
                        alt={
                          secret.revelado
                            ? `Carta ${secret.description}`
                            : `Carta Oculta`
                        }
                        onError={(e) => {
                          e.currentTarget.src = "/cartas/5.png";
                        }}
                      />
                    ))}
                  </div>
                )}

                <div className="sets_detective">
                  {(detectiveSetsByPlayer[player.player_id!] ?? []).map(
                    (setInfo) => {
                      const cover = setInfo.images.find(
                        (d) => String(d) !== "14" && String(d) !== "15",
                      );
                      const isFirst = i === 0;
                      const isLast = i === MAX_PLAYERS - 1;
                      return (
                        <div
                          key={`set_${player.player_id}_${setInfo.setId}`}
                          className={
                            "set_detective" +
                            (isFirst ? " set-detective-left" : "") +
                            (isLast ? " set-detective-right" : "")
                          }
                          style={{
                            position: "relative",
                            display: "inline-block",
                          }}
                        >
                          {cover ? (
                            <img
                              className="set_detective_card"
                              src={`/cartas/${cover}.png`}
                              alt={`Set ${setInfo.setId} - ${cover}`}
                              onError={(e) => {
                                e.currentTarget.src = "/cartas/back.png";
                              }}
                            />
                          ) : null}
                          {/* Overlay de todas las cartas del set */}
                          <div className="set_detective_overlay">
                            {setInfo.images.map((desc, idx) => (
                              <img
                                key={idx}
                                className="set_detective_overlay_card"
                                src={`/cartas/${desc}.png`}
                                alt={`Detective ${desc}`}
                                onError={(e) => {
                                  e.currentTarget.src = "/cartas/back.png";
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default Jugadores;
