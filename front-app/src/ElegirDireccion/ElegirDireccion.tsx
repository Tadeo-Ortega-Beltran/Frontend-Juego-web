import React, { useState, useEffect } from 'react';
import { on, off } from '../services/Websocket';
import Api from '../services/Api';
import './ElegirDireccion.css';
import type { Player } from '../interfaz_partida/InterfazPartida';

interface Props {
  myPlayerID: number;
  players: Player[]; 
}

interface DireccionEventData {
  game_id: number;
  event_card_id: number;
  actor_player_id: number;
}

function ElegirDireccion({ myPlayerID, players }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [actorPlayer, setActorPlayer] = useState<Player | null>(null);
  const [eventData, setEventData] = useState<DireccionEventData | null>(null);

  useEffect(() => {
    const handleElegirDireccion = (payload: any) => {
      
      if (payload.actor_player_id === myPlayerID) {
        setEventData({
          game_id: payload.game_id,
          actor_player_id: payload.actor_player_id,
          event_card_id: payload.event_card_id
        });
        setIsOpen(true);
        setActorPlayer(null); 
      } else {
        const actor = players.find((p) => p.player_id === payload.actor_player_id);
        setActorPlayer(actor || null);
        setIsOpen(false); 
      }
    };

    const handleQuitarEspectador = () => {
      setActorPlayer(null);
      setIsOpen(false);
    };

    on("elegir_direccion_evento", handleElegirDireccion);
    on("elegir_cartas", handleQuitarEspectador);

    return () => {
      off("elegir_direccion_evento", handleElegirDireccion);
      off("elegir_cartas", handleQuitarEspectador);
    };
  }, [myPlayerID, players]); 

  const handleDireccionSubmit = async (direction: "left" | "right") => {
    if (!eventData) return;

    const info = {
      game_id: eventData.game_id,
      player_id: eventData.actor_player_id,
      event_card_id: eventData.event_card_id,
      direction: direction,
    };

    try {
      await Api.putData(`elegir_direccion_evento`, info);
      setIsOpen(false);
      setEventData(null);
    } catch (err) {
      console.error("Error al enviar la dirección:", err);
      alert("Error al seleccionar la dirección. Intenta de nuevo.");
    }
  };

  if (actorPlayer !== null) {
    return (
      <div className="overlay">
        <div className="seleccionarJugador_espectador">
          <h2>{actorPlayer.player_name} está eligiendo una dirección</h2>
          <div className="jugadorCard">
            <img
              src={actorPlayer.player_avatar}
              alt={actorPlayer.player_name}
              className="jugadorAvatar"
            />
            <p className="jugadorNombre">{actorPlayer.player_name}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isOpen) {
    return (
      <div className="overlay">
        <div className="modal-direccion-actor">
          <h2>Dead Card Folly</h2>
          <p>Elige en qué dirección quieres intercambiar una carta:</p>
          <div className="botones-direccion">
            <button 
              className="btn-direccion"
              onClick={() => handleDireccionSubmit("left")}
            >
              Izquierda
            </button>
            <button 
              className="btn-direccion"
              onClick={() => handleDireccionSubmit("right")}
            >
              Derecha
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default ElegirDireccion;