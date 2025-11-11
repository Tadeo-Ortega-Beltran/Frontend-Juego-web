import { useState, useEffect } from "react";
import { on, off } from "../services/Websocket";
import type { Card } from "./InterfazPartida";
import type { DetectiveSetInfo } from "./InterfazPartida";
import "./PanelJugador.css";
import Api from "../services/Api";
import JugarSet from "../JugarSet/JugarSet";

function PanelJugador({
  gameId,
  myPlayerID,
  detectiveSetsByPlayer,
  miTurno,
  setMiTurno,
  setPrimerTurno,
  myCards,
  setMyCards,
  onEndTurn,
  onJugarCarta,
  descarteCompleto,
  setDescarteCompleto,
  enDesgracia,
  setDrawDraft,
}: {
  gameId: number;
  myPlayerID: number;
  detectiveSetsByPlayer: Record<number, DetectiveSetInfo[]>;
  miTurno: boolean;
  setMiTurno: React.Dispatch<React.SetStateAction<boolean>>;
  setPrimerTurno: React.Dispatch<React.SetStateAction<number | null>>;
  myCards: Card[];
  setMyCards: React.Dispatch<React.SetStateAction<Card[]>>;
  onEndTurn: () => void;
  onJugarCarta: (carta: Card) => void;
  descarteCompleto: boolean;
  setDescarteCompleto: React.Dispatch<React.SetStateAction<boolean>>;
  enDesgracia: boolean;
  setDrawDraft: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [selectedDescription, setSelectedDescription] = useState<string[]>([]);

  // ESCUCHA A EVENTOS DEL WEBSOCKET
  useEffect(() => {
    // Handler para el evento jugador_descarto
    const handleJugadorDescarto = (payload: any) => {
      if (payload.player_id === myPlayerID) {
        setDescarteCompleto(true);
        setMyCards(payload.remaining_hand);
      }
    };

    // Handler para el evento cambio_de_turno
    const handleCambioDeTurno = (payload: any) => {
      if (payload.new_turn_player_id === myPlayerID) {
        setMiTurno(true);
        setPrimerTurno(myPlayerID);
        setDescarteCompleto(false);
      } else {
        setMiTurno(false);
        setPrimerTurno(payload.new_turn_player_id);
        setDescarteCompleto(false);
      }
    };

    const handleJugadorRepone = (payload: any) => {
      if (payload.player_id === myPlayerID) {
        setMyCards(
          payload.new_player_hand.map((c: any) => ({
            card_id: c.card_id,
            card_type: c.card_type,
            description: c.description,
            discarded: c.discarded,
          })),
        );
      }
    };

    // Handler para el evento carta_enviada (Card Trade)
    const handleCartaEnviada = (payload: any) => {
      const p = payload.datos ?? payload;
      if (p.from_player_id === myPlayerID) {
        setMyCards(p.from_player_hand);
      } else if (p.to_player_id === myPlayerID) {
        setMyCards(p.to_player_hand);
      }
    };

    on("jugador_repone", handleJugadorRepone);
    on("jugador_descarta", handleJugadorDescarto);
    on("cambio_de_turno", handleCambioDeTurno);
    on("carta_enviada", handleCartaEnviada);

    return () => {
      off("jugador_descarta", handleJugadorDescarto);
      off("cambio_de_turno", handleCambioDeTurno);
      off("jugador_repone", handleJugadorRepone);
      off("carta_enviada", handleCartaEnviada);
    };
  }, [myPlayerID, setMyCards, setDescarteCompleto]);

  // --- SELECCIONAR CARTA ---
  const toggleCardSelection = (cardID: number, cardDescription: string) => {
    if (!miTurno || descarteCompleto) return;

    // verificamos si la carta ya está seleccionada
    const isSelected = selectedCards.includes(cardID);

    if (isSelected) {
      // quitar carta
      setSelectedCards((prev) => prev.filter((id) => id !== cardID));
      setSelectedDescription((prev) => {
        const idx = prev.indexOf(cardDescription);
        if (idx === -1) return prev;
        return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
      });
    } else {
      // agregar carta
      setSelectedCards((prev) => [...prev, cardID]);
      setSelectedDescription((prev) => [...prev, cardDescription]);
    }
  };

  // --- DESCARTAR ---
  const handleDescartar = async () => {
    if (selectedCards.length === 0) return;

    try {
      // Enviar info al back
      await Api.putData(`descartar`, {
        player_id: myPlayerID,
        game_id: gameId,
        card_ids: selectedCards,
      });

      // Elimina las cartas descartadas de la mano local
      // setMyCards(prev => prev.filter(c => !selectedCards.includes(c.card_id)));

      // Limpia selección y cambia estado
      setSelectedCards([]);
      setSelectedDescription([]);
      setDescarteCompleto(true);
    } catch (error) {
      console.error("Error al descartar:", error);
    }
  };

  const handleJugarClick = () => {
    if (selectedCards.length !== 1) {
      alert("Debes seleccionar una (y solo una) carta para jugar.");
      return;
    }

    const cartaParaJugar = myCards.find((c) => c.card_id === selectedCards[0]);

    if (!cartaParaJugar || cartaParaJugar.card_type !== "event") {
      alert("Solo puedes jugar cartas de tipo 'Evento'.");
      return;
    }

    onJugarCarta(cartaParaJugar);
    setSelectedCards([]);
    setSelectedDescription([]);
  };

  const deshabilitarDescartar =
    selectedCards.length === 0 || (enDesgracia && selectedCards.length > 1);

  const NOT_SO_FAST_ID = "16";

  const isNotSoFastSelected =
    selectedCards.length === 1 && selectedDescription[0] === NOT_SO_FAST_ID;

  const deshabilitarJugarEvento =
    selectedCards.length !== 1 || (enDesgracia && !isNotSoFastSelected);

  return (
    <div id="panel">
      <div id="turno_holder">
        {miTurno && (
          <div id="controles">
            <div id="aviso_turno">
              <p>ES TU TURNO:</p>
            </div>
            {!descarteCompleto && (
              <>
                <button
                  onClick={handleJugarClick}
                  disabled={deshabilitarJugarEvento}
                >
                  JUGAR EVENTO
                </button>
                <button
                  onClick={handleDescartar}
                  disabled={deshabilitarDescartar}
                >
                  DESCARTAR
                </button>
              </>
            )}
            {descarteCompleto && (
              <button id="boton_terminar_turno" onClick={onEndTurn}>
                TERMINAR TURNO
              </button>
            )}
            {
              <JugarSet
                selectedDescription={selectedDescription}
                selectedCards={selectedCards}
                setMyCards={setMyCards}
                setSelectedCards={setSelectedCards}
                setSelectedDescription={setSelectedDescription}
                myPlayerID={myPlayerID}
                gameId={gameId}
                setDescarteCompleto={setDescarteCompleto}
                enDesgracia={enDesgracia}
                detectiveSetsByPlayer={detectiveSetsByPlayer}
                setDrawDraft={setDrawDraft}
              />
            }
          </div>
        )}
      </div>
      <div id="cartas_mano">
        {myCards.map((card, idx) => (
          <img
            key={card.card_id}
            id={idx === myCards.length - 1 ? "carta_mano_ultima" : undefined}
            className={`carta_mano${miTurno ? " carta_mano_mi_turno" : ""} ${
              selectedCards.includes(card.card_id) ? " carta_seleccionada" : ""
            } ${enDesgracia ? " carta-desgracia" : ""}`}
            src={`/cartas/${card.description}.png`}
            alt={`Carta ${card.description}`}
            onClick={() => toggleCardSelection(card.card_id, card.description)}
          />
        ))}
      </div>
    </div>
  );
}

export default PanelJugador;
