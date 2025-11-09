import { useEffect, useRef, useState } from "react";
import { on, off } from "../services/Websocket";
import ModalSeleccionCartas from "../interfaz_partida/ModalSeleccionCartas/ModalSeleccionCartas";



export default function VentanaCardTrade({ myPlayerID }) {
  const payloadRef = useRef<any>(null);
  const [visible, setVisible] = useState(false);


  useEffect(() => {
    const handler = (data: any) => {
      const p = data.datos ?? data;
      payloadRef.current = p;
      if (p.event_name === "card_trade") {
        setVisible(true);
      }
    };
    on("elegir_cartas", handler);
    return () => {
      off("elegir_cartas", handler);
    };
  }, []);

  const handleClose = () => {
    setVisible(false);
    payloadRef.current = null;
  };


  const handleCartaSeleccionada = () => {
    setVisible(false);
    payloadRef.current = null;
    // Si necesitas enviar la carta seleccionada, hazlo aquí
    // Por ejemplo: Api.putData('intercambiar_carta', { carta_id: carta.card_id, ... })
  }

  if (!visible || !payloadRef.current) return null;

  const payload = payloadRef.current;
  // Buscar el objeto de player_choices correspondiente al jugador actual
  const miChoice = payload.players_choices?.find(
    (choice: any) => String(choice.player_id) === String(myPlayerID)
  );
  const esPropio = !!miChoice;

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