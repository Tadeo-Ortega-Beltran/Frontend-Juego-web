import { useState, useEffect } from 'react';
import { on, off } from '../services/Websocket';
import Api from "../services/Api";
import Jugadores from "./Jugadores";
import Barajas from "./Barajas";
import PanelJugador from "./PanelJugador";
import './InterfazPartida.css';
import SeleccionarJugador from '../Seleccionar/SeleccionarJugador';
import SeleccionarSecreto from '../Seleccionar/SeleccionarSecreto';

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
  const [draftCards, setDraftCards] = useState<Card[]>([]);
  const [turnos, setTurnos] = useState<number[]>([]);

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

      // DEBUG: inspecciona todo el payload recibido
      console.log('[getDataPartida] data:', data);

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
      // hay que agregarles el campo de discarded = false o q venga del back  
      setDraftCards(Array.isArray(data.draft_cards)? data.draft_cards : []);
      
      // Normaliza "turnos" a number[] (player_id en orden)
      const turnosRaw = (data as any)?.turnos ?? (data as any)?.turns ?? [];
      let normalized: number[] = [];
      if (Array.isArray(turnosRaw)) {
        normalized =
          typeof turnosRaw[0] === 'number'
            ? turnosRaw as number[]
            : turnosRaw.map((t: any) => Number(t?.player_id)).filter(Number.isFinite);
      } else if (turnosRaw && typeof turnosRaw === 'object') {
        // ejemplo: { "1": 5, "2": 7, "3": 10 } => [5,7,10]
        normalized = Object.keys(turnosRaw)
          .sort((a, b) => Number(a) - Number(b))
          .map(k => Number((turnosRaw as any)[k]))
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

    // Handler para el evento partida_termino
    const handlePartidaTermino = (payload: any) => {
      setScreen("victory");
    };
    
    on("partida_termino", handlePartidaTermino);
    return () => {
      off("partida_termino", handlePartidaTermino);
    };
    // eslint-disable-next-line
  }, []);

  const handleEndTurn = async () => {
    try {
      const dataCards = await Api.putData(`robar/${gameId}/${myPlayerID}`);
      if(dataCards.player_id === myPlayerID){  
        setMyCards(
          dataCards.new_player_hand.map((c: any) => ({
            card_id: c.card_id,
            card_type: c.card_type,
            description: c.description,
            discarded: c.discarded  
          }))
        );
      }
      
      const data = await Api.putData(`pasar_turno/${gameId}`);
      setPrimerTurno(data.new_turn_player_id);
      setMiTurno(false);
    } catch (err) {
      console.log("Error al intentar terminal el turno:", err);
    }
  };
  // HTML MODULO

  return (
    <div id='main'>
      <Jugadores 
        players={players} 
        myPlayerID={myPlayerID} 
        asesino={asesino} 
        complice={complice} 
        primerTurno={primerTurno}
        mySecrets={mySecrets} 
        setMySecrets={setMySecrets}
        turnos={turnos} />
      <Barajas 
        draft_cards={draftCards}
      />
      <PanelJugador
        gameId={gameId}
        myPlayerID={myPlayerID} 
        miTurno={miTurno} 
        setMiTurno={setMiTurno}
        setPrimerTurno={setPrimerTurno}
        myCards={myCards} 
        setMyCards={setMyCards} 
        onEndTurn={handleEndTurn}
        />

        <SeleccionarJugador myPlayerID={myPlayerID} players={players} />
        <SeleccionarSecreto myPlayerID={myPlayerID} players={players} />
    </div>
  );
}

export default InterfazPartida;



