import { useState, useEffect } from "react";
import { on, off } from "../services/Websocket";
import type { Card } from "./InterfazPartida.tsx";
import "./Barajas.css";
import SetActual from "../SetActual/SetActual";
import Api from "../services/Api";

function Barajas({
  draft_cards,
  setDraftCards,
}: {
  draft_cards: Card[];
  setDraftCards: React.Dispatch<React.SetStateAction<Card[]>>;
}) {
  const [ultimaCarta, setUltimaCarta] = useState(1);

  const handleRobarDraft = async (carta_robada: Card) => {
    try {
      const data = await Api.putData(`robar_draft/`, carta_robada);
      const new_draft = Array.isArray(data.draft_cards) ? data.draft_cards : [];
      setDraftCards(new_draft);
    } catch (err) {
      console.log("Error al actualizar y pedir draft card", err);
    }
  };

  useEffect(() => {
    // Handler para el evento jugador_descarta
    const handleJugadorDescarta = (payload: any) => {
      if (payload.discarded_cards && payload.discarded_cards.length > 0) {
        const ultimaCarta_v =
          payload.discarded_cards[payload.discarded_cards.length - 1];
        setUltimaCarta(ultimaCarta_v.description);
      }
    };
    // Suscribirse al evento
    on("jugador_descarta", handleJugadorDescarta);
    // Cleanup al desmontar
    return () => {
      off("jugador_descarta", handleJugadorDescarta);
    };
  }, [setUltimaCarta, ultimaCarta]);

  return (
    <div id="barajas">
      <SetActual />

      <img id="draw" src="/cartas/deck_izq.png" alt="mazo" />

      <div id="draft_container">
        {draft_cards.map((card) => (
          <img
            id={`draft_cards_${card.card_id}`}
            key={card.card_id}
            className="carta_draft"
            src={`/cartas/${card.description}.png`}
            alt={`Carta ${card.description}`}
            onClick={() => handleRobarDraft(card)}
          />
        ))}
      </div>

      <img
        id="last_card"
        src={`/cartas/${ultimaCarta}.png`}
        alt="última carta"
      />
    </div>
  );
}

export default Barajas;
