import { useState, useEffect } from "react";
import { on, off } from "../services/Websocket";
import type { Card, Player } from "./InterfazPartida.tsx";
import "./Barajas.css";
import SetActual from "../SetActual/SetActual";
import Api from "../services/Api";

function Barajas({
  draft_cards,
  setDraftCards,
  myPlayerID,
  gameId,
  drawDraft,
  setDrawDraft,
}: {
  draft_cards: Card[];
  setDraftCards: React.Dispatch<React.SetStateAction<Card[]>>;
  myPlayerID: number;
  gameId: number;
  drawDraft: boolean;
  setDrawDraft: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [ultimaCarta, setUltimaCarta] = useState(1);

  const onClickRobarDraft = async (card_id: number) => {
    const datosDraft = {
      game_id: gameId,
      player_id: myPlayerID,
      card_id: card_id,
    };
    if (!drawDraft) return;
    try {
      await Api.putData(`robar_draft`, datosDraft);
      //const new_draft = Array.isArray(data.draft_cards) ? data.draft_cards : [];
      //setDraftCards(new_draft);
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
      if (payload.player_id === myPlayerID) {
        setDrawDraft(true);
      }
    };
    // Suscribirse al evento
    on("jugador_descarta", handleJugadorDescarta);
    const handleRobarDraft = (payload: any) => {
      if (payload.game_id !== gameId) return;
      // traduzco a Card
      const newDraftCards: Card[] = payload.draft_cards.map((c: any) => ({
        card_id: c.card_id,
        card_type: c.card_type,
        description: c.description,
        discarded: false,
      }));

      // Actualizo
      setDraftCards(newDraftCards);
    };
    on("robar_draft", handleRobarDraft);

    const handleEndTurn = () => {
      setDrawDraft(false);
    };
    on("cambio_de_turno", handleEndTurn);
    return () => {
      off("jugador_descarta", handleJugadorDescarta);
      off("robar_draft", handleRobarDraft);
      off("cambio_de_turno", handleEndTurn);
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
            onClick={() => onClickRobarDraft(card.card_id)}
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
