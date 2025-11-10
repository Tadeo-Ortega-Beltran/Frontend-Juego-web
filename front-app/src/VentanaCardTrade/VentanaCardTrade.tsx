import { useEffect, useRef, useState } from "react";
import { on, off } from "../services/Websocket";

import Api from "../services/Api";
import ModalSeleccionCartas from "../interfaz_partida/ModalSeleccionCartas/ModalSeleccionCartas";



export default function VentanaCardTrade({ myPlayerID }) {
  const payloadRef = useRef<any>(null);
  const playersChoicesRef = useRef<any[]>([]);
  const actorIdRef = useRef<number | null>(null);
  const targetIdRef = useRef<number | null>(null);
  const [visible, setVisible] = useState(false);
  const [esperandoOtroJugador, setEsperandoOtroJugador] = useState(false);
  const [cerrarEspectador, setCerrarEspectador] = useState(false);
  const mySelectedCardIdRef = useRef<number | null>(null);

  const resetTradeState = () => {
    payloadRef.current = null;
    playersChoicesRef.current = [];
    setVisible(false);
    setEsperandoOtroJugador(false);
    setCerrarEspectador(false);
  };

  useEffect(() => {
    const handlerElegirCartas = (data: any) => {
      const p = data.datos ?? data;
      if (p.event_name !== "card_trade") return;

      // Guardar payload completo
      payloadRef.current = p;

      // Persistir sólo una vez la lista de choices
      /*if (playersChoicesRef.current.length === 0 && Array.isArray(p.players_choices)) {
        playersChoicesRef.current = p.players_choices.map(c => ({ ...c })); // copia defensiva
      }*/

      if (playersChoicesRef.current.length === 0 && Array.isArray(p.players_choices)) {
        playersChoicesRef.current = p.players_choices.map(c => ({ ...c }));
        // Deducción de actor y target según estructura conocida
        const first = p.players_choices[0];
        if (first) {
          actorIdRef.current = Number(first.player_id);
          targetIdRef.current = Number(first.to_player_id);
        }
      }  

      setVisible(true);
      setEsperandoOtroJugador(false);
    };

    const handlerEnviarCarta = async (data: any) => {
      console.log("Evento WS 'enviar_carta' recibido:", data);
      setEsperandoOtroJugador(false);

      const p = data.datos ?? data;
      if (!playersChoicesRef.current.length) return;

      const isActor = Number(myPlayerID) === Number(actorIdRef.current);
      const isTarget = Number(myPlayerID) === Number(targetIdRef.current);

      if (!isActor && !isTarget) {
        // Espectador
        return;
      }

      // NUEVO: solo actuar cuando este tick de envío es mío
      const fromId = p.from_player_id ?? p.player_id;
      if (String(fromId) !== String(myPlayerID)) {
        // No es mi turno de enviar (p.ej. está enviando el actor)
        return;
      }

      // Base del body
      let from_player_id = p.player_id;
      let to_player_id = p.to_player_id;
      let card_id: number | null = p.selected_card?.card_id ?? null;

      if (isTarget) {
        // Requisito 1: invertir IDs
        from_player_id = p.player_id;
        to_player_id = p.to_player_id;
        // Requisito 2: usar la carta seleccionada propia almacenada
        card_id = mySelectedCardIdRef.current;
      }

      if (!card_id) {
        console.error("[CardTrade] card_id inexistente al enviar", {
          isActor,
          isTarget,
          stored: mySelectedCardIdRef.current,
          payload: p
        });
        return;
      }

      const body = {
        game_id: p.game_id,
        from_player_id,
        to_player_id,
        card_id,
        event_card_id: p.event_card_id,
      };

      try {
        console.log("Body enviado a /enviar_carta:", body);
        await Api.putData("enviar_carta", body);
        // Cerrar tras enviar mi parte
        setVisible(false);
        payloadRef.current = null;
      } catch (err) {
        console.error("Error enviando carta al backend:", err);
      }
    };

    on("elegir_cartas", handlerElegirCartas);
    on("enviar_carta", handlerEnviarCarta);
    return () => {
      off("elegir_cartas", handlerElegirCartas);
      off("enviar_carta", handlerEnviarCarta);
    };
  }, [myPlayerID]);

  const handleClose = () => {
    setVisible(false);
    payloadRef.current = null;
    setEsperandoOtroJugador(false);
  };


  const handleCartaSeleccionada = async (cartaSeleccionada) => {
  const payload = payloadRef.current;
  // Buscar el objeto player_choices correspondiente al jugador actual
  const miChoice = payload.players_choices?.find(
    (choice) => String(choice.player_id) === String(myPlayerID)
  );
  // Obtener el to_player_id del objeto encontrado
  const toPlayerId = miChoice?.to_player_id ?? null;

  // Construir el body para el endpoint
  const body = {
    player_id: myPlayerID,
    game_id: payload.game_id,
    selected_card_id: cartaSeleccionada.card_id,
    event_name: "card_trade",
    event_card_id: payload.event_card_id ?? null,
    available_cards: miChoice?.hand ?? [],
    to_player_id: toPlayerId, // <-- agregado aquí
  };
  try {
    console.log("Body enviado a /elegir_carta:", body);
    mySelectedCardIdRef.current = cartaSeleccionada.card_id;
    await Api.putData("elegir_carta", body);
    
  } catch (err) {
    console.error("Error enviando carta seleccionada:", err);
  }
  setVisible(false);
  payloadRef.current = null;
  setEsperandoOtroJugador(true);
}


  if (esperandoOtroJugador) {
  return (
    <div className="overlay-notificacion">
      <div className="modal-notificacion">
        <p>El otro jugador está eligiendo su carta</p>
        <button onClick={() => setEsperandoOtroJugador(false)}>
          Cerrar
        </button>
      </div>
    </div>
  );
}

  if (!visible || !payloadRef.current) return null;

  const payload = payloadRef.current;
  // Buscar el objeto de player_choices correspondiente al jugador actual
  const miChoice = payload.players_choices?.find(
    (choice: any) => String(choice.player_id) === String(myPlayerID)
  );
  const esPropio = !!miChoice;

  // Detectar si el jugador es espectador (no participa en el intercambio)
  const playerIdsEnIntercambio = payload.players_choices?.map((choice: any) => String(choice.player_id)) ?? [];
  const esEspectador = !playerIdsEnIntercambio.includes(String(myPlayerID));

  if (visible && esEspectador && !cerrarEspectador) {
    return (
      <div className="overlay-notificacion">
        <div className="modal-notificacion">
          <p>Se jugó Card Trade y dos jugadores están intercambiando cartas...</p>
          <button onClick={() => setCerrarEspectador(true)}>
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  else if (visible && esPropio) {
    return (
        <ModalSeleccionCartas
        cartas={miChoice?.hand ?? []}
        onCartaSeleccionada={handleCartaSeleccionada}
        onCerrar={handleClose}
        />
    );
  }
}

