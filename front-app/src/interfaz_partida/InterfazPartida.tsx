import { useState, useEffect } from 'react';
import { connectWebSocket, on, off } from '../services/Websocket';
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

  // SI TERMINÓ LA PARTIDA CAMBIO A LA PANTALLA DE VICTORIA
  useEffect(() => {
    // Handler para el evento partida_termino
    const handlePartidaTermino = (payload: any) => {
      setScreen("victory");
    };

    on("partida_termino", handlePartidaTermino);

    return () => off("partida_termino", handlePartidaTermino);
  }, []);
  
  /*const tu_turno : boolean;
  const sos_killer : boolean;
    const tu_complice : string;
  */

  return (
    <div id='main'>
      <div id='jugadores'></div>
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