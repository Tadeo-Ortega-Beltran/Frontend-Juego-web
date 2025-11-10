import { useState, useEffect } from "react";
import { on, off } from "../services/Websocket";
import type { Card, Player } from "./InterfazPartida.tsx";
import "./Barajas.css";
import SetActual from "../SetActual/SetActual";
import Api from "../services/Api";
import { loadSession, saveSession } from "../services/Session";

function Barajas({
  draft_cards,
  setDraftCards,
  myPlayerID,
  gameId,
}: {
  draft_cards: Card[];
  setDraftCards: React.Dispatch<React.SetStateAction<Card[]>>;
  myPlayerID: number;
  gameId: number;
}) {
  // Última carta descartada persistida para sobrevivir F5
  const initialLastDiscard = (() => {
    const sess = loadSession();
    return sess?.snapshot?.last_discard_card || sess?.lastDiscardCard || 1;
  })();
  const [ultimaCarta, setUltimaCarta] = useState(initialLastDiscard);

  const onClickRobarDraft = async (card_id: number) => {
    const datosDraft = {
      game_id: gameId,
      player_id: myPlayerID,
      card_id: card_id,
    };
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
        const ultimaCartaObj = payload.discarded_cards[payload.discarded_cards.length - 1];
        const lastDesc = ultimaCartaObj.description;
        setUltimaCarta(lastDesc);
        // Persistir en snapshot y campo directo para acceso rápido
        const sess = loadSession();
        const snap = sess.snapshot || {};
        saveSession({
          lastDiscardCard: lastDesc,
          snapshot: { ...snap, last_discard_card: lastDesc }
        });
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
    // Cleanup al desmontar
    return () => {
      off("jugador_descarta", handleJugadorDescarta);
    };
  }, [setUltimaCarta]);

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
