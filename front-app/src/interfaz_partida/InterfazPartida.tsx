import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import Api from "../services/Api";
import Jugadores from "./Jugadores";
import Barajas from "./Barajas";
import PanelJugador from "./PanelJugador";
import './InterfazPartida.css';


function InterfazPartida( { setScreen }: { setScreen: (screen: string) => void } ) {

  // TO DO: obtener estos datos de la partida con API y actualizarlos con el WS
  // MOCKING DE TODAS LA DATA NECESARIA
  const [players, setPlayers] = useState([
  {id: "Ramiro", avatar: 0},
  {id: "Emiliano", avatar: 0},
  {id: "Pablo", avatar: 0},
  {id: "Tadeo", avatar: 0},
  {id: "Martin", avatar: 0},
  {id: "Renzo", avatar: 0}
  ]);

  const [myCards, setMyCards] = useState(['07', '18', '21', '10', '27', '13'])
  const [mySecrets, setMySecrets] = useState(['03', ''])
  const [miTurno, setMiTurno] = useState(false);
  const [soyAsesino, setSoyAsesino] = useState(false);
  const [soyComplice, setSoyComplice]= useState(false);
  

  // WS: SI TERMINÓ LA PARTIDA CAMBIO A LA PANTALLA DE VICTORIA
  useEffect(() => {
    // Handler para el evento partida_termino
    const handlePartidaTermino = (payload: any) => {
      setScreen("victory");
    };
    on("partida_termino", handlePartidaTermino);
    return () => off("partida_termino", handlePartidaTermino);
  }, []);

  return (
    <div id='main'>
      <Jugadores players={players} soyAsesino/> {/* TO DO: 1) implementar caso vista "yo asesino/complice" => ver al otro */}
      <Barajas/>
      <PanelJugador miTurno/>
    </div>
  )
}

export default InterfazPartida;