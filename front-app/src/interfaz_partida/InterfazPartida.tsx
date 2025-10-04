import { useState, useEffect } from 'react';
import { on, off } from '../services/Websocket';
import Api from "../services/Api";
import Jugadores from "./Jugadores";
import Barajas from "./Barajas";
import PanelJugador from "./PanelJugador";
import './InterfazPartida.css';

export interface Secret {
  secret_id: number;
  card_type?: string;
  description?: string;
  revelado?: boolean;
}
export interface Card {
  card_id: number;
  card_type?: string;
  description?: string;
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

function InterfazPartida({ setScreen, gameId, player }: { setScreen: (screen: string) => void; gameId: number; player: any }) {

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

  // ADAPTADOR DE DATOS DEL BACKEND
  const adaptPlayers = (playersRaw: any[]): Player[] => playersRaw.map(p => ({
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
          : null
      );

      // Busca al jugador propio usando player_id
      const me = adaptedPlayers.find(p => p.player_id === myPlayerID);
      setMyCards(me?.player_cards ?? []);
      setMySecrets(me?.player_secrets ?? []);
      setMiTurno(data.current_turn_player_id === myPlayerID);

      setAsesinoId(data.murderer_player_id);
      setCompliceId(data.accomplice_player_id);

    } catch (err) {
      console.log("error al traer datos partida iniciada:", err);
    }
  };

  // HANDLER DE FINALIZACION PARTIDA

  useEffect(() => {
    getDataPartida();

    // Handler para el evento partida_termino
    const handlePartidaTermino = (payload: any) => {
      setScreen("victory");
    };

    const handleRobarCarta = (payload: {
      player_id: string;
      game_id: string;
      stolen_cards: Array<{
      card_id: number;
      game_id: number;
      player_id?: string;
      card_type: string;
      description: string;
      discarded: boolean;
    }>; remaining: number; }) => {
      if(payload.player_id === myPlayerID) {
        setMyCards(prev => [
          ...prev, 
          ...payload.stolen_carts.map(c => ({
            card_id: c.card_id,
            card_type: c.card_type,
            description: c.description,
            discarded: c.discarded  
          }))
        ])
      }
    
    }
    
    on("partida_termino", handlePartidaTermino);
    on("robar_cartas", handleRobarCarta);
    return () => {
      off("partida_termino", handlePartidaTermino);
      off("robar_cartas", handleRobarCarta);
    };
    // eslint-disable-next-line
  }, []);

  // HTML MODULO

  return (
    <div id='main'>
      <Jugadores 
        players={players} 
        myPlayerID={myPlayerID} 
        asesino={asesino} 
        complice={complice} 
        primerTurno={primerTurno} />
      <Barajas />
<<<<<<< HEAD
      <PanelJugador gameId={gameId} myPlayerID={myPlayerID} miTurno={miTurno} setMiTurno={setMiTurno} myCards={myCards} setMyCards={setMyCards} mySecrets={mySecrets} setMySecrets={setMySecrets} />
=======
      <PanelJugador 
        myPlayerID={myPlayerID} 
        miTurno={miTurno} 
        setMiTurno={setMiTurno} 
        myCards={myCards} 
        setMyCards={setMyCards} 
        mySecrets={mySecrets} 
        setMySecrets={setMySecrets} />
>>>>>>> 475e57a (SCRUM-17: Addded handlers for "robar partida" event)
    </div>
  );
}

export default InterfazPartida;

  
