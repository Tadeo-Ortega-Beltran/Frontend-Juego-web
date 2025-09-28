import { useState, useEffect } from 'react'
import { connectWebSocket, on, off } from "./services/Websocket";
import InterfazPartida from './interfaz_partida/InterfazPartida'

import './App.css'

function App() {
  const [screen, setScreen] = useState("interfaz_partida");
  const [wsId, setWsId] = useState<string | null>(null);

  useEffect(() => {
    // 1. Conectar al WebSocket
    connectWebSocket();

    // 2. Handler que se ejecuta cuando llega el ws_id
    const handleWsId = (datos: any) => {
      if (datos?.ws_id) {
        setWsId(datos.ws_id);
        console.log("🆔 ID WebSocket recibido ws_id:", datos.ws_id);
      }
    };

    // 3. Escuchar el evento "ws_id" que manda el back
    on("websocket id", handleWsId);

    // 4. Limpieza al desmontar
    return () => {
      off("ws_id", handleWsId);
    };
  })

  const screenRender = () => {  
    switch(screen) {
      case "interfaz_partida":
        return <InterfazPartida setScreen={setScreen} gameId={gameId} player={player}/>
    }
  };

  return (
    <>
      <div className='App'>{screenRender()}</div>
    </>
  )
}

export default App