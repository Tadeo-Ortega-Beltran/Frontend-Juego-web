  import { useState, useEffect } from 'react';
  import { on, off } from '../services/Websocket';
  import Api from "../services/Api";
  import Jugadores from "./Jugadores";
  import Barajas from "./Barajas";
  import PanelJugador from "./PanelJugador";
  import './InterfazPartida.css';

  export interface Secret {
    secret_id: number;      // o number, según tu estructura real
    secret_type?: number;
    revelado: boolean;
    }
    export interface Card {
      card_id: number;
    }
    export interface Player {
    player_id: number;
    player_name: string;
    player_avatar: string;
    player_secrets: Secret[];
    player_cards: Card[];
    }

  function InterfazPartida( { setScreen, gameId, player }: { setScreen: (screen: string) => void ; gameId:number ; player: any} ) {

    // INICIALIZACION DE VARIABLES

    const myPlayerID = player.name
    const [players, setPlayers] = useState<Player[]>([]);
    const [myCards, setMyCards] = useState<Card[]>([]);
    const [mySecrets, setMySecrets] = useState<Secret[]>([]); 
    const [miTurno, setMiTurno] = useState<boolean>(false);
    const [primerTurno, setPrimerTurno] = useState<string>("");
    const [asesino, setAsesino] = useState<string>("");
    const [complice, setComplice] = useState<string>("");
    // API: para buscar en el back toda la información

    const getDataPartida = async () => {
      try {
        const data = await Api.getData(`partida/${gameId}/iniciada`);
        setPlayers(data.players);

        const player = data.players.find(p => p.player_id === data.turno);
        if (player) {
          setPrimerTurno(player.player_name);
        }
        setMyCards((data.players.find(player => player.player_name === myPlayerID) || {}).player_cards || []);
        setMySecrets((data.players.find(player => player.player_name === myPlayerID) || {}).player_secrets || []);
        setMiTurno(data.turno === myPlayerID);

        const asesinoPlayer = data.players.find((player: Player) =>
          player.player_secrets.some((secret: Secret) => secret.secret_id === 3)
        );
        const complicePlayer = data.players.find((player: Player) =>
          player.player_secrets.some((secret: Secret) => secret.secret_id === 4)
        );
        setAsesino(asesinoPlayer ? asesinoPlayer.player_name : "");
        setComplice(complicePlayer ? complicePlayer.player_name : "");
      } catch (err) {
        console.log("error al traer datos partida iniciada:", err);
      }
    }

    // HANDLER DE FINALIZACION PARTIDA

    useEffect(() => {
      getDataPartida();

      // Handler para el evento partida_termino
      const handlePartidaTermino = (payload: any) => {
        setScreen("victory");
      };
      on("partida_termino", handlePartidaTermino);
      return () => off("partida_termino", handlePartidaTermino);
    }, []);

    // HTML MODULO

    return (
      <div id='main'>
        <Jugadores players={players} myPlayerID={myPlayerID} asesino={asesino} complice={complice} primerTurno={primerTurno}/> {/* TO DO: 1) implementar caso vista "yo asesino/complice" => ver al otro */}
        <Barajas/>
        <PanelJugador myPlayerID={myPlayerID} miTurno={miTurno} setMiTurno={setMiTurno} myCards={myCards} setMyCards={setMyCards} mySecrets={mySecrets} setMySecrets={setMySecrets}/>
      </div>
    )
  }

  export default InterfazPartida;