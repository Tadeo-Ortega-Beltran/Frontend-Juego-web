import { useState, useEffect } from "react";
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
import NSFNotification from "../NotSoFastComponent/NSFNotification";
import VotacionPYS from "../VotacionPYS/VotacionPYS";

export interface Secret {
  secret_id: number;
  card_type?: string;
  description?: string;
  revelado?: boolean;
}
export interface Card {
  card_id: number;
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
  // Sets de detective por jugador: player_id -> array de { setId, images }
  const [detectiveSetsByPlayer, setDetectiveSetsByPlayer] = useState<Record<number, DetectiveSetInfo[]>>({});
  const [mostrarModalAshes, setMostrarModalAshes] = useState<boolean | null>(null);
  const [cartasParaElegir, setCartasParaElegir] = useState<Card[]>([]);
  const [cartaEventoEnJuego, setCartaEventoEnJuego] = useState<Card | null>(
    null,
  );
  const [draftCards, setDraftCards] = useState<Card[]>([]);
  const [turnos, setTurnos] = useState<number[]>([]);
  const [descarteCompleto, setDescarteCompleto] = useState(false);
  const [mostrarNotificacion, setMostrarNotificacion] = useState(false);
  const [mensajeNotificacion, setMensajeNotificacion] = useState("");
  const [mostrarEarlyTrain, setMostrarEarlyTrain] = useState(false);
  const [mensajeEarlyTrain, setMensajeEarlyTrain] = useState("");

  const [cardId, setCardId] = useState(0); // solo para look into the ashes
  const [actorId, setActorId] = useState(0); // solo para look in to the ashes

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

        return currentPlayers; // No modificar el estado
      });
    };

    on("partida_termino", handlePartidaTermino);

    const handleShowAshesOptions = (payload: any) => {
      if(payload.event_name === "look_into_ashes"){
        setActorId(payload.player_id);
        setCardId(payload.event_card_id);

        if (payload.player_id === myPlayerID) {
          const cardOptions = payload.available_cards; //acá hay que ver que campo es el que debo poner
          if (cardOptions && Array.isArray(cardOptions)) {
            setCartasParaElegir(cardOptions);
            setMostrarModalAshes(true); // Abre el modal ahora
          }
        }  else {
          // Si NO soy yo → soy espectador
          setMostrarModalAshes(false); // Mostrar NotSoFast
        }
      }
    };
    on("elegir_cartas", handleShowAshesOptions);

    const handleEventoJugado = (payload: any) => {
      const datos = payload?.datos ?? payload;
      if ( payload.event_code === "23") {
        setMensajeNotificacion("Se Jugo Delay The Murderer Scape");
        setMostrarNotificacion(true);
      } else if ( payload.event_code === "24") {
        setMensajeEarlyTrain(
          "Se Jugo Early Train To Paddington",
        );
        setMostrarEarlyTrain(true);
      } else {
        console.warn("evento_jugado desconocido", datos);
      }
    };
    on("evento_pendiente", handleEventoJugado);

    return () => {
      off("partida_termino", handlePartidaTermino);
      off("elegir_cartas", handleShowAshesOptions);
      off("evento_pendiente", handleEventoJugado);
    };
    // eslint-disable-next-line
  }, [gameId]);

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

    if (cartaJugada.description === "20") {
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
      />
      <SeleccionarJugador myPlayerID={myPlayerID} players={players} myCards={myCards}/>
      <SeleccionarJugadorEvento
        myPlayerID={myPlayerID}
        players={players}
        gameId={gameId}
        myCards={myCards}
      />

      <SeleccionarSecreto myPlayerID={myPlayerID} players={players} myCards={myCards}/>
      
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
      <NSFNotification players={players}/>
      <VotacionPYS myPlayerID={myPlayerID} players={players} />
    </div>
  );
}

export default InterfazPartida;
