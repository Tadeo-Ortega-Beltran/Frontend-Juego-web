import { useState, useEffect, useRef } from "react";
import { on, off } from "../services/Websocket";
import Api from "../services/Api";
import Jugadores from "./Jugadores";
import Barajas from "./Barajas";
import PanelJugador from "./PanelJugador";
import "./InterfazPartida.css";
import ModalSeleccionCartas from "./ModalSeleccionCartas/ModalSeleccionCartas";
import SeleccionarJugador from "../Seleccionar/SeleccionarJugador";
import SeleccionarJugadorEvento from "../seleccionarJugadorEvento/SeleccionarJugadorEvento";
import SeleccionarSecreto from "../Seleccionar/SeleccionarSecreto";
import SeleccionarSet from "../Seleccionar/SeleccionarSet";
import SeleccionarSetAñadirDet from "../VentanaAñadirDetective/SeleccionarSetAñadirDet";
import VentanaDelayEscape from "../VentanaDelayEscape/VentanaDelayEscape";
import VentanaEarlyTrainToPaddington from "../VentanaEarlyTrainToPaddington/VentanaEarlyTrainToPaddington";
import VentanaCardTrade from "../VentanaCardTrade/VentanaCardTrade";
import NSFNotification from "../NotSoFastComponent/NSFNotification";
import ModalElegirDireccion from "../ElegirDireccion/ElegirDireccion";
import ElegirCartasDeadCardFolly from "../ElegirCartasDeadCardFolly/ElegirCartasDeadCardFolly";
import VentanaEsperaDCF from "../VentanaEsperaDCF/VentanaEsperaDCF";
import VotacionPYS from "../VotacionPYS/VotacionPYS";

export interface Secret {
  secret_id: number;
  card_type?: string;
  description?: string;
  revelado?: boolean;
}
export interface Card {
  card_id: number;
  game_id: number;
  player_id: number;
  card_type?: string;
  description: string;
  discarded?: boolean;
}
export interface Player {
  player_id: number;
  player_name: string;
  player_avatar: string;
  player_secrets: Secret[];
  player_cards: Card[];
  murderer?: boolean;
  accomplice?: boolean;
  is_host?: boolean;
}

// Tipo para sets de detective
export type DetectiveSetInfo = { setId: number; images: string[] };

function InterfazPartida({
  setScreen,
  gameId,
  player,
  setGanadores,
}: {
  setScreen: (screen: string) => void;
  gameId: number;
  player: any;
  setGanadores: (g: string[]) => void;
}) {
  // INICIALIZACION DE VARIABLES

  // Usa player_id para identificar al jugador propio (más robusto que por nombre)
  const myPlayerID = player.player_id;
  const [players, setPlayers] = useState<Player[]>([]);
  const [myCards, setMyCards] = useState<Card[]>([]);
  const [mySecrets, setMySecrets] = useState<Secret[]>([]);
  const [miTurno, setMiTurno] = useState<boolean>(false);
  const [primerTurno, setPrimerTurno] = useState<number | null>(null);
  const [asesino, setAsesinoId] = useState<number | null>(null);
  const [complice, setCompliceId] = useState<number | null>(null);
  const [mostrarModalAshes, setMostrarModalAshes] = useState<boolean | null>(
    null,
  );
  // Sets de detective por jugador: player_id -> array de { setId, images }
  const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState<
    Record<number, DetectiveSetInfo[]>
  >({});
  const [cartasParaElegir, setCartasParaElegir] = useState<Card[]>([]);
  const [cartaEventoEnJuego, setCartaEventoEnJuego] = useState<Card | null>(
    null,
  );
  const [draftCards, setDraftCards] = useState<Card[]>([]);
  const [drawDaft, setDrawDraft] = useState<boolean>(false);
  const [turnos, setTurnos] = useState<number[]>([]);
  const [descarteCompleto, setDescarteCompleto] = useState(false);
  const [mostrarNotificacion, setMostrarNotificacion] = useState(false);
  const [mensajeNotificacion, setMensajeNotificacion] = useState("");
  const [mostrarEarlyTrain, setMostrarEarlyTrain] = useState(false);
  const [mensajeEarlyTrain, setMensajeEarlyTrain] = useState("");
  const [mostrarVentanaCardTrade, setMostrarVentanaCardTrade] = useState(false);
  const [enDesgracia, setEnDesgracia] = useState(false);
  const [cardId, setCardId] = useState(0); // solo para look into the ashes
  const [actorId, setActorId] = useState(0); // solo para look in to the ashes
  const [mostrarModalDCF, setMostrarModalDCF] = useState(false);
  const [eventoIdFromPayload, setEventoIdFromPayload] = useState<number | null>(
    null,
  );
  const [dcfToPlayerId, setDcfToPlayerId] = useState<number | null>(null);
  const [cartasSnapshotDCF, setCartasSnapshotDCF] = useState<Card[]>([]);
  const [esperandoJugadoresDCF, setEsperandoJugadoresDCF] = useState(false);
  const [dcfPlayerCount, setDcfPlayerCount] = useState(0); // Cuántos jugadores esperamos
  const [dcfCounter, setDcfCounter] = useState(0); // Cuántos han terminado
  const mySelectedCardIdRef = useRef<number | null>(null);

  // ADAPTADOR DE DATOS DEL BACKEND
  const adaptPlayers = (playersRaw: any[]): Player[] =>
    playersRaw.map((p) => ({
      player_id: p.player_id,
      player_name: p.name ?? "", // fallback a string vacío si no existe
      player_avatar: p.avatar ?? "",
      player_secrets: Array.isArray(p.hand_secrets) ? p.hand_secrets : [],
      player_cards: Array.isArray(p.hand_cards) ? p.hand_cards : [],
      murderer: !!p.murderer,
      accomplice: !!p.accomplice,
      is_host: !!p.is_host,
    }));

  const normalizeCardForApi = (c: any): Card => ({
    card_id: Number(c.card_id),
    game_id: Number(c.game_id ?? gameId),
    player_id: Number(c.player_id ?? myPlayerID),
    card_type: c.card_type ?? c.type ?? "",
    description: c.description ?? "",
    discarded: !!c.discarded,
  });

  const getDataPartida = async () => {
    try {
      const data = await Api.getData(`partida/${gameId}/iniciada`);

      // Adapta el array de jugadores al formato frontend
      const adaptedPlayers = adaptPlayers(data.players ?? []);
      setPlayers(adaptedPlayers);

      setPrimerTurno(
        typeof data.current_turn_player_id === "number"
          ? data.current_turn_player_id
          : null,
      );

      // Busca al jugador propio usando player_id
      const me = adaptedPlayers.find((p) => p.player_id === myPlayerID);
      setMyCards(me?.player_cards ?? []);
      setMySecrets(me?.player_secrets ?? []);
      setMiTurno(data.current_turn_player_id === myPlayerID);

      setAsesinoId(data.murderer_player_id);
      setCompliceId(data.accomplice_player_id);
      // hay que agregarles el campo de discarded = false o q venga del back
      setDraftCards(Array.isArray(data.draft_cards) ? data.draft_cards : []);

      // Normaliza "turnos" a number[] (player_id en orden)
      // Soporta distintas claves del backend: turnos | turns | turn_order
      const turnosRaw =
        (data as any)?.turnos ??
        (data as any)?.turns ??
        (data as any)?.turn_order ??
        [];
      let normalized: number[] = [];
      if (Array.isArray(turnosRaw)) {
        normalized =
          typeof turnosRaw[0] === "number"
            ? (turnosRaw as number[])
            : turnosRaw
                .map((t: any) => Number(t?.player_id))
                .filter(Number.isFinite);
      } else if (turnosRaw && typeof turnosRaw === "object") {
        // ejemplo: { "1": 5, "2": 7, "3": 10 } => [5,7,10]
        normalized = Object.keys(turnosRaw)
          .sort((a, b) => Number(a) - Number(b))
          .map((k) => Number((turnosRaw as any)[k]))
          .filter(Number.isFinite);
      }
      setTurnos(normalized);
    } catch (err) {
      console.log("error al traer datos partida iniciada:", err);
    }
  };

  // HANDLER DE FINALIZACION PARTIDA

  useEffect(() => {
    getDataPartida();
    // eslint-disable-next-line
  }, [gameId]);

  useEffect(() => {
    const handlePartidaTermino = (payload: any) => {
      // 1. Extraer IDs de ganadores (filtrando campos del sistema)
      const ganadoresIds: number[] = Object.keys(payload)
        .filter((key) => key !== "game_id" && key !== "state")
        .map((key) => payload[key])
        .filter((v) => v !== null && v !== undefined && v !== "")
        .map((v) => (typeof v === "number" ? v : Number(v)))
        .filter((id) => Number.isFinite(id));

      // 2. Consultar el estado actual de players en el momento de la ejecución
      setPlayers((currentPlayers) => {
        const idToName = new Map(
          currentPlayers.map((p) => [p.player_id, p.player_name]),
        );

        // 3. Traducir IDs a nombres
        const ganadoresNombres: string[] = ganadoresIds
          .map((id) => idToName.get(id))
          .filter(
            (name): name is string =>
              typeof name === "string" && name.trim().length > 0,
          );

        setGanadores(ganadoresNombres);
        setScreen("victory");

        return currentPlayers;
      });
    };

    on("partida_termino", handlePartidaTermino);

    const handleElegirCartasRouter = (payload: any) => {
      if (payload.event_name === "look_into_ashes") {
        setActorId(payload.player_id);
        setCardId(payload.event_card_id);
        if (payload.player_id === myPlayerID) {
          const cardOptions = payload.available_cards;
          if (cardOptions && Array.isArray(cardOptions)) {
            setCartasParaElegir(cardOptions);
            setMostrarModalAshes(true);
          }
        } else {
          setMostrarModalAshes(false);
        }
      } else if (payload.event_name === "dead_card_folly") {
        console.log("Payload 'elegir_cartas' (DCF) RECIBIDO:", payload);

        // ... (Tu lógica para encontrar 'myPairing' se queda igual)
        const pairs = payload.pairs;
        if (!pairs || !Array.isArray(pairs)) {
          console.error(
            "DCF Error: 'pairs' no es un array en el payload 'elegir_cartas'",
            payload,
          );
          return;
        }
        const myPairing = pairs.find(
          (pair) => pair.from_player_id === myPlayerID,
        );
        if (!myPairing) {
          console.error(
            `DCF Error: No pude encontrar mi player_id (${myPlayerID}) en la lista 'pairs'`,
            pairs,
          );
          return;
        }

        // Guardamos los IDs
        setEventoIdFromPayload(payload.event_card_id);
        setDcfToPlayerId(myPairing.to_player_id);

        // --- ¡AQUÍ ESTÁ EL ARREGLO! ---

        // 4. Creamos la "foto" (snapshot) de la mano actual
        // (Esto también arregla el bug anterior de que se veía la carta jugada)
        const manoActualFiltrada = myCards.filter((carta) => {
          // Excluye la carta que se acaba de jugar (si 'cartaEventoEnJuego' existe)
          return (
            !cartaEventoEnJuego || carta.card_id !== cartaEventoEnJuego.card_id
          );
        });

        // 5. Guardamos esa "foto" en el NUEVO estado
        setCartasSnapshotDCF(manoActualFiltrada);

        setDcfPlayerCount(pairs.length);
        // 2. Reseteamos el contador de "terminados"
        setDcfCounter(0);
        // 3. Abrimos el modal de selección
        setMostrarModalDCF(true);
      }
    };
    on("elegir_cartas", handleElegirCartasRouter);

    const handleEventoJugado = (payload: any) => {
      const datos = payload?.datos ?? payload;
      if (payload.event_code === "23") {
        setMensajeNotificacion("Se Jugo Delay The Murderer Scape");
        setMostrarNotificacion(true);
      } else if (payload.event_code === "24") {
        setMensajeEarlyTrain("Se Jugo Early Train To Paddington");
        setMostrarEarlyTrain(true);
      } else {
        console.warn("evento_jugado desconocido", datos);
      }
    };
    on("evento_pendiente", handleEventoJugado);

    const handleEnviarCarta = async (payload: any) => {
      console.log("RAW PAYLOAD 'enviar_carta' RECIBIDO:", payload);

      // Usamos el 'payload' directamente como me dijiste
      if (!payload) {
        console.error("Payload 'enviar_carta' inválido:", payload);
        return;
      }

      // Comprobamos si el payload es para mí
      // (Usamos una comprobación robusta por si acaso)
      const remitente_id = payload.player_id || payload.from_player_id;
      if (remitente_id !== myPlayerID) {
        return;
      }

      // Leemos el 'eventoIdFromPayload' del estado
      // (¡OJO! Esto puede causar 'stale state', pero es lo que pediste)
      if (!eventoIdFromPayload) {
        console.error(
          "Error: 'enviar_carta' recibido, pero 'eventoIdFromPayload' (state) es null.",
        );
        return;
      }

      let body = {
        game_id: payload.game_id,
        from_player_id: remitente_id,
        to_player_id: payload.to_player_id,
        card_id: payload.selected_card.card_id,
        event_card_id: eventoIdFromPayload, // <-- Lo lee del estado
      };

      if (!body.card_id) {
        console.error(
          "Error: 'enviar_carta' no trajo 'selected_card.card_id'",
          payload,
        );
        return;
      }
      if (!body.to_player_id) {
        // ¡Si esto pasa, el bug del backend (to_player_id: null) sigue ahí!
        console.error(
          "Error: 'enviar_carta' recibido, pero 'to_player_id' sigue siendo null.",
          payload,
        );
        alert("Error del servidor: El destinatario de la carta es nulo.");
        return;
      }

      if (myPlayerID === payload.to_player_id) {
        body = {
          game_id: payload.game_id,
          from_player_id: remitente_id,
          to_player_id: payload.to_player_id,
          card_id: mySelectedCardIdRef.current,
          event_card_id: eventoIdFromPayload, // <-- Lo lee del estado
        };
      }

      console.log("Intentando llamar a /enviar_carta con este body:", body);

      try {
        await Api.putData(`enviar_carta`, body);
        console.log("LOG: Carta enviada exitosamente via /enviar_carta.");

        // Limpiamos AMBOS estados
        setEventoIdFromPayload(null);
        setDcfToPlayerId(null); // <-- Limpiamos el nuevo estado
      } catch (err) {
        console.error(
          "Error al llamar a /enviar_carta:",
          err,
          "Body enviado:",
          body,
        );
        alert("Error al enviar tu carta. El juego puede estar desincronizado.");
      }
    };
    on("enviar_carta", handleEnviarCarta);

    const handleCartaEnviada = (payload: any) => {
      if (!payload) {
        console.error(
          "Payload 'carta_enviada' inválido, sin 'datos':",
          payload,
        );
        return;
      }

      setDcfCounter((prev) => prev + 1);

      const fromId = payload.from_player_id;
      const toId = payload.to_player_id;
      const fromHand = payload.from_player_hand;
      const toHand = payload.to_player_hand;

      console.log(`LOG: 'carta_enviada' recibida. ${fromId} -> ${toId}`);

      if (myPlayerID === fromId) {
        setMyCards(fromHand);
      } else if (myPlayerID === toId) {
        setMyCards(toHand);
      }
      setPlayers((currentPlayers) =>
        currentPlayers.map((player) => {
          if (player.player_id === fromId) {
            return { ...player, player_cards: fromHand };
          }
          if (player.player_id === toId) {
            return { ...player, player_cards: toHand };
          }
          return player;
        }),
      );
    };
    on("carta_enviada", handleCartaEnviada);

    const handleDSActualizada = (payload: any) => {
      // Verificar que el payload tenga la estructura esperada
      if (!payload || !Array.isArray(payload.players_social_disgrace)) {
        console.warn(
          "Payload de desgracia_social_actualizada inválido:",
          payload,
        );
        return;
      }

      // Buscar mi jugador en el array de updates
      const miActualizacion = payload.players_social_disgrace.find(
        (update: any) => update.player_id === myPlayerID,
      );

      // Si encontré mi actualización y desgracia_social es true
      if (miActualizacion && miActualizacion.desgracia_social === true) {
        setEnDesgracia(true);
      } else if (
        miActualizacion &&
        miActualizacion.desgracia_social === false
      ) {
        // Opcional: resetear si vuelve a false
        setEnDesgracia(false);
      }
    };

    on("desgracia_social_actualizada", handleDSActualizada);
    return () => {
      off("partida_termino", handlePartidaTermino);
      off("elegir_cartas", handleElegirCartasRouter);
      off("evento_pendiente", handleEventoJugado);
      off("enviar_carta", handleEnviarCarta);
      off("carta_enviada", handleCartaEnviada);
      off("desgracia_social_actualizada", handleDSActualizada);
    };
    // eslint-disable-next-line
  }, [gameId, myCards, cartaEventoEnJuego, eventoIdFromPayload]);

  useEffect(() => {
    // No hacer nada si el contador o el total es 0
    if (dcfCounter === 0 || dcfPlayerCount === 0) {
      return;
    }

    console.log(
      `Progreso DCF: ${dcfCounter} / ${dcfPlayerCount} intercambios completados.`,
    );

    // Si el número de "cartas enviadas" es igual o mayor al de jugadores
    if (dcfCounter >= dcfPlayerCount) {
      console.log(
        "¡Todos los intercambios DCF completados! Cerrando modal de espera.",
      );

      setEsperandoJugadoresDCF(false); // <-- ¡Cerrar modal!
      setDcfCounter(0); // <-- Reset
      setDcfPlayerCount(0); // <-- Reset
    }
  }, [dcfCounter, dcfPlayerCount]);

  const handleEndTurn = async () => {
    try {
      if (myCards.length >= 6) {
        // Solo pasar el turno sin intentar robar
        const data = await Api.putData(`pasar_turno/${gameId}`, {});
        setPrimerTurno(data.new_turn_player_id);
        setMiTurno(false);
        return;
      }
      console.log("robar:", gameId, myPlayerID);
      await Api.putData(`robar/${gameId}/${myPlayerID}`, {});

      const data = await Api.putData(`pasar_turno/${gameId}`, {});
      setPrimerTurno(data.new_turn_player_id);
      setMiTurno(false);
    } catch (err) {
      console.log("Error al intentar terminal el turno:", err);
    }
  };

  const handleJugarCarta = async (cartaJugada: Card) => {
    const datosDeLaJugada = {
      player_id: myPlayerID,
      game_id: gameId,
      card_ids: [cartaJugada.card_id],
    };
    setDrawDraft(true);
    if (cartaJugada.description === "20" || cartaJugada.description === "19") {
      setCartaEventoEnJuego(cartaJugada);
    }

    try {
      console.log("datos de la jugada:", datosDeLaJugada);
      const respuestaJugar = await Api.putData(`jugar_carta`, datosDeLaJugada);
      // console.log("Respuesta de /jugar_carta:", respuestaJugar);
      // El frontend ya no abre el modal, espera el evento del WebSocket.
    } catch (error) {
      console.error("El servidor rechazó la jugada:", error);
      alert("No puedes jugar esa carta en este momento.");
      setCartaEventoEnJuego(null);
    }
  };

  const handleCartaElegidaDeCenizas = async (cartaElegida: Card) => {
    if (!cartaEventoEnJuego) {
      console.error(
        "Error crítico: No se encontró la carta de evento original.",
      );
      return;
    }

    const datosDeLaEleccion = {
      player_id: myPlayerID,
      game_id: gameId,
      selected_card_id: cartaElegida.card_id,
      event_name: "card_selection",
      event_card_id: cartaEventoEnJuego.card_id,
      available_cards: cartasParaElegir,
    };

    try {
      const respuestaElegir = await Api.putData(
        `elegir_carta`,
        datosDeLaEleccion,
      );
      setMostrarModalAshes(null);
      setCartaEventoEnJuego(null);
    } catch (error) {
      console.error("El servidor rechazó la elección:", error);
      alert("No se pudo procesar tu elección.");
    }
  };

  const handleCerrarModal = () => {
    setMostrarModalAshes(null);
    setCartaEventoEnJuego(null);
  };

  const handleCartaElegidaDeDCF = async (cartaElegida: Card) => {
    // Leemos AMBOS estados
    const evento_id_a_enviar = eventoIdFromPayload;
    const to_player_id_a_enviar = dcfToPlayerId; // <-- Leemos el nuevo estado

    if (!evento_id_a_enviar) {
      console.error("Error crítico DCF: eventoIdFromPayload es null.");
      return;
    }
    if (!to_player_id_a_enviar) {
      console.error(
        "Error crítico DCF: dcfToPlayerId es null (el estado está vacío).",
      );
      return;
    }

    const sourceCards =
      cartasSnapshotDCF && cartasSnapshotDCF.length
        ? cartasSnapshotDCF
        : myCards;
    const available_cards_payload = sourceCards
      .filter(
        (c) =>
          !(cartaEventoEnJuego && c.card_id === cartaEventoEnJuego.card_id),
      )
      .map(normalizeCardForApi);

    const datosDeLaEleccion = {
      player_id: myPlayerID,
      game_id: gameId,
      selected_card_id: cartaElegida.card_id,
      event_name: "dead_card_folly",
      event_card_id: evento_id_a_enviar,
      available_cards: available_cards_payload,
      to_player_id: to_player_id_a_enviar,
    };

    console.log(
      "Intentando llamar a /elegir_carta con este body:",
      datosDeLaEleccion,
    );

    try {
      mySelectedCardIdRef.current = cartaElegida.card_id;
      await Api.putData(`elegir_carta`, datosDeLaEleccion);
      setMostrarModalDCF(false);
      setCartasSnapshotDCF([]);
      setEsperandoJugadoresDCF(true);
      // (No limpiamos los estados aquí, esperamos a 'handleEnviarCarta')
    } catch (error) {
      console.error(
        "El servidor rechazó la elección (DCF):",
        error,
        "Body enviado:",
        datosDeLaEleccion,
      );
      alert("No se pudo procesar tu elección.");
    }
  };

  // HTML MODULO

  return (
    <div id="main">
      <Jugadores
        players={players}
        setPlayers={setPlayers}
        myPlayerID={myPlayerID}
        detectiveSetsByPlayer={detectiveSetsByPlayer}
        setDetectiveSetsByPlayer={setDetectiveSetsByPlayer}
        asesino={asesino}
        complice={complice}
        primerTurno={primerTurno}
        mySecrets={mySecrets}
        setMySecrets={setMySecrets}
        turnos={turnos}
      />
      <Barajas
        draft_cards={draftCards}
        setDraftCards={setDraftCards}
        myPlayerID={myPlayerID}
        gameId={gameId}
        drawDraft={drawDaft}
        setDrawDraft={setDrawDraft}
      />
      <PanelJugador
        gameId={gameId}
        myPlayerID={myPlayerID}
        detectiveSetsByPlayer={detectiveSetsByPlayer}
        miTurno={miTurno}
        setMiTurno={setMiTurno}
        setPrimerTurno={setPrimerTurno}
        myCards={myCards}
        setMyCards={setMyCards}
        onEndTurn={handleEndTurn}
        onJugarCarta={handleJugarCarta}
        descarteCompleto={descarteCompleto}
        setDescarteCompleto={setDescarteCompleto}
        enDesgracia={enDesgracia}
        setDrawDraft={setDrawDraft}
      />
      <SeleccionarJugador
        myPlayerID={myPlayerID}
        players={players}
        myCards={myCards}
      />
      <SeleccionarJugadorEvento
        myPlayerID={myPlayerID}
        players={players}
        gameId={gameId}
        myCards={myCards}
      />

      <SeleccionarSecreto
        myPlayerID={myPlayerID}
        players={players}
        myCards={myCards}
      />

      <ModalSeleccionCartas
        cartas={cartasParaElegir}
        onCartaSeleccionada={handleCartaElegidaDeCenizas}
        onCerrar={handleCerrarModal}
        myCards={myCards}
        mostrarModalAshes={mostrarModalAshes}
        setMostrarModalAshes={setMostrarModalAshes}
        gameId={gameId}
        myPlayerId={myPlayerID}
        eventCardId={cardId}
        actorId={actorId}
      />

      <SeleccionarSet
        myPlayerID={myPlayerID}
        players={players}
        setDescarteCompleto={setDescarteCompleto}
        myCards={myCards}
      />
      <SeleccionarSetAñadirDet
        myPlayerID={myPlayerID}
        players={players}
        setDescarteCompleto={setDescarteCompleto}
        myCards={myCards}
      />
      <VentanaDelayEscape
        isOpen={mostrarNotificacion}
        mensaje={mensajeNotificacion}
        onCerrar={() => setMostrarNotificacion(false)}
        myCards={myCards}
        myPlayerID={myPlayerID}
        gameId={gameId}
      />
      <VentanaEarlyTrainToPaddington
        isOpen={mostrarEarlyTrain}
        mensaje={mensajeEarlyTrain}
        onCerrar={() => setMostrarEarlyTrain(false)}
        myCards={myCards}
        myPlayerID={myPlayerID}
        gameId={gameId}
      />
      <VentanaCardTrade myPlayerID={myPlayerID} />
      <NSFNotification players={players} />
      <ModalElegirDireccion myPlayerID={myPlayerID} players={players} />
      <ElegirCartasDeadCardFolly
        isOpen={mostrarModalDCF}
        cartas={cartasSnapshotDCF}
        onCartaSeleccionada={handleCartaElegidaDeDCF}
      />
      <VentanaEsperaDCF isOpen={esperandoJugadoresDCF} />
      <VotacionPYS myPlayerID={myPlayerID} players={players} />
    </div>
  );
}

export default InterfazPartida;
