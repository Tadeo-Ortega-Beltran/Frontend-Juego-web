import { useState, useEffect } from 'react'
import Homepage from './Homepage/Homepage'
import FormularioCrearPartida from './FormularioCrearPartida/FormularioCrearPartida'
import { connectWebSocket, on, off } from "./services/Websocket";
import './App.css'

function App() {
  const [screen, setScreen] = useState("homepage");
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
      off("websocket id", handleWsId);
    };
  })

  const screenRender = () => {  
    switch(screen) {
      case "homepage":
        return <Homepage setScreen={setScreen} />

      case "form_create_game":
        return <FormularioCrearPartida wsID = {wsId}/>
    }
  };

  return (
    <>
      <div className='App'>{screenRender()}</div>
    </>
  )
}

export default App