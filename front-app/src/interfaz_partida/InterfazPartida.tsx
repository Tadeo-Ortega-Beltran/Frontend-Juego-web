import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import Api from "../services/Api";
import Jugadores from "./Jugadores";
import Barajas from "./Barajas";
import PanelJugador from "./PanelJugador";
import './InterfazPartida.css';


function InterfazPartida( { setScreen }: { setScreen: (screen: string) => void } ) {

  // TO DO: obtener estos datos de la partida con API y actualizarlos con el WS

  // MOCKING DE TODAS LA DATA NECESARIA ----------------------------------------------
  const [players, setPlayers] = useState([
  { id: "Ramiro", avatar: "brent", secretos: ["05", "05", "05"] },
  { id: "Emiliano", avatar: "marple", secretos: ["05", "03", "05"] },
  { id: "Pablo", avatar: "poirot", secretos: ["05", "05", "05"] },
  { id: "Tadeo", avatar: "quin", secretos: ["05", "05", "05"] },
  { id: "Martin", avatar: "satterthwaite", secretos: ["05", "04", "05"] },
  { id: "Renzo", avatar: "tommyberesford", secretos: ["05", "05", "05"] }
  ]);
  const myPlayerID = "Emiliano"
  const [myCards, setMyCards] = useState(['07', '18', '21', '10', '27', '13'])
  const [mySecrets, setMySecrets] = useState(['03', '05', '05'])
  const [miTurno, setMiTurno] = useState(true);
  const asesinoPlayer = players.find(player => player.secretos.includes("03"));
  const complicePlayer = players.find(player => player.secretos.includes("04"));

  const asesino = asesinoPlayer ? asesinoPlayer.id : "";
  const complice = complicePlayer ? complicePlayer.id : "";

  // --------------------------------------------------------------------------------

  // Si la partida termina --> cambiamos la pantalla
  useEffect(() => {
    // Handler para el evento partida_termino
    const handlePartidaTermino = (payload: any) => {
      setScreen("victory");
    };
    on("partida_termino", handlePartidaTermino);
    return () => off("partida_termino", handlePartidaTermino);
  }, []);

  // HTML
  return (
    <div id='main'>
      <Jugadores players={players} myPlayerID={myPlayerID} asesino={asesino} complice={complice}/> {/* TO DO: 1) implementar caso vista "yo asesino/complice" => ver al otro */}
      <Barajas/>
      <PanelJugador miTurno={miTurno} myCards={myCards} mySecrets={mySecrets}/>
    </div>
  )
}

export default InterfazPartida;