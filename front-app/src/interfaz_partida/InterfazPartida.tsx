import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
import Api from "../services/Api";
import Jugadores from "./Jugadores";
import './InterfazPartida.css';


  // COSAS A TRAER
    // [1 sola vez] 
      //  miplayerID
      //  jugadores
        //  (nombres (string) e imagenes)
      //  cartas que me tocan de primera (secretos y cartas) -> si soy asesino/complice: noto los roles
    // [cada vez que ocurre] con el WS ya lo puedo hacer
      //  de quien es el turno actual



function InterfazPartida( { setScreen }: { setScreen: (screen: string) => void } ) {

  
  
  /*const tu_turno : boolean;
  const sos_killer : boolean;
    const tu_complice : string;
  */

  // Estado inicial para los jugadores
  const [players, setPlayers] = useState([
  {id: "Ramiro", avatar: 0},
  {id: "Emiliano", avatar: 0},
  {id: "Pablo", avatar: 0},
  {id: "Tadeo", avatar: 0},
  {id: "Martin", avatar: 0},
  {id: "Renzo", avatar: 0}
]);

  // PEDIDOS al back por API
    // jugadores (nicknames y avatares)
  /*const getStartedGamePlayers = async (gameId) => {
    try {
      // Consulta a la API con el id de la partida
      const startedData = await Api.getData(`partida/${gameId}/iniciada`, {});
      
      // Extrae solo id y avatar de cada jugador
      const playerInfo = startedData.players.map(player => ({
        id: player.id,
        avatar: player.avatar
      }));
      
      setPlayers(playerInfo);
    } catch (err) {
      console.error("Error al traer jugadores de la partida iniciada:", err);
    }
  };*/

  // Escuchas del WS
  // SI TERMINÓ LA PARTIDA CAMBIO A LA PANTALLA DE VICTORIA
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
      <Jugadores players={players}/>
      <div id='barajas'>
        <div id='draw'></div>
        <div id='descarte'></div>
      </div>
      <div id='panel_jugador'>
        <div id='turnero'></div>
        <div id='mano'></div>
        <div id='secretos'></div>
      </div>
    </div>
  )
}

export default InterfazPartida;