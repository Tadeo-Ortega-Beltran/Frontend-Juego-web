import { useState, useEffect } from 'react'
import Homepage from './Homepage/Homepage'
import FormularioCrearPartida from './FormularioCrearPartida/FormularioCrearPartida'
import { connectWebSocket, on, off } from "./services/Websocket";
import './App.css'

interface Player {
  player_id: number
  name: string
  avatar: string
}

interface GameInfo {
  game_id: number
  cant_players: number
  max_players: number
  min_players: number
  host_id: number
}

interface JoinResponse {
  game: GameInfo
  player: Player
}

function App() {
  const [screen, setScreen] = useState("homepage");
  const [wsId, setWsId] = useState<string | null>(null);
  const [gameId, setGameId] = useState<number | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);

  useEffect(() => {
    // 1. Conectar al WebSocket
    connectWebSocket();
    // 2. Handler que se ejecuta cuando llega el ws_id
    const handleWsId = (datos: any) => {
      if (datos?.ws_id) {
        setTimeout(() => {
          setWsId(datos.ws_id);
        }, 1000);
        console.log("🆔 ID WebSocket recibido ws_id:", wsId);
      }
    };

    // 3. Escuchar el evento "ws_id" que manda el back
    on("websocket id", handleWsId);

    // 4. Limpieza al desmontar
    return () => {
      off("websocket id", handleWsId);
    };
  }, []);

  useEffect(() => {
    if (wsId) {
    console.log("Estado actualizado, wsId ahora es:", wsId);
    }
  }, [wsId]);

  const screenRender = () => {  
    switch(screen) {
      case "homepage":
        return <Homepage setScreen={setScreen} setGameId={setGameId}/>

      case "form_create_game":
        return <FormularioCrearPartida wsId = {wsId} setGameId={setGameId} setPlayer={setPlayer}/>
      case "form_unirse_partida":
        return <FormularioUnirse wsId = {wsId} setPlayer={setPlayer} gameId={gameId} setScreen={setScreen}/>
    }
  };

  return (
    <>
      <div className='App'>{screenRender()}</div>
    </>
  )
}

export default App