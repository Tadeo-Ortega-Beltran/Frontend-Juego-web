import { useEffect, useRef, useState } from "react";
import { on, off } from "../services/Websocket";

import Api from "../services/Api";
import ModalSeleccionCartas from "../interfaz_partida/ModalSeleccionCartas/ModalSeleccionCartas";



export default function VentanaCardTrade({ myPlayerID }) {
  const payloadRef = useRef<any>(null);
  const [visible, setVisible] = useState(false);
  const [esperandoOtroJugador, setEsperandoOtroJugador] = useState(false);
  const [cerrarEspectador, setCerrarEspectador] = useState(false);

  useEffect(() => {
    const handlerElegirCartas = (data: any) => {
      const p = data.datos ?? data;
      payloadRef.current = p;
      if (p.event_name === "card_trade") {
        setVisible(true);
        setEsperandoOtroJugador(false); // Oculta el cartel si llega un nuevo evento
      }
    };

    const handlerEnviarCarta = async (data: any) => {
      console.log("Evento WS 'enviar_carta' recibido:", data);
      setEsperandoOtroJugador(false); // Oculta el cartel para todos

      const p = data.datos ?? data;

      // Construir el body con los valores correctos del evento recibido
      const body = {
        game_id: p.game_id,
        from_player_id: p.player_id,
        to_player_id: p.to_player_id,
        card_id: p.selected_card.card_id,
        event_card_id: p.event_card_id,
      };

      try {
        console.log("Body enviado a /enviar_carta:", body);
        await Api.putData("enviar_carta", body);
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
          <p>Dos jugadores están intercambiando cartas...</p>
          <button onClick={() => setCerrarEspectador(true)}>
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  if (!esPropio) {
    return (
      <div className="ventana-card-trade">
        <h2>Se están intercambiando cartas</h2>
      </div>
    );
  }

  // Usar el modal reutilizable para selección de cartas, sacando las cartas de la mano del jugador
  return (
    <ModalSeleccionCartas
      cartas={miChoice?.hand ?? []}
      onCartaSeleccionada={handleCartaSeleccionada}
      onCerrar={handleClose}
    />
  );
}


