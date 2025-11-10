import { useState, useEffect } from 'react'
import { connectWebSocket, on, off, sendWebSocketMessage } from "./services/Websocket";
import { loadSession, persistScreen, persistWsId, clearSession } from "./services/Session";
import Homepage from './Homepage/Homepage'
import FormularioCrearPartida from './FormularioCrearPartida/FormularioCrearPartida'
import Lobby from './Lobby/Lobby';
import FormularioUnirse from './FormularioUnirse/FormularioUnirse'
import InterfazPartida from './interfaz_partida/InterfazPartida'
import './App.css'
import PantallaVictoria from './PantallaVictoria/PantallaVictoria';
import PantallaRevelarAsesino from './PantallaRevelarAsesino/PantallaRevelarAsesino';

interface Player {
  player_id: number
  name: string
  avatar: string
}

function App() {
  // Inicializar desde sessionStorage para evitar parpadeos al recargar
  const initialSession = (() => {
    try { return loadSession(); } catch { return {}; }
  })() as any;
  const [screen, setScreen] = useState(initialSession?.screen || "homepage");
  const [wsId, setWsId] = useState<string | null>(initialSession?.wsId || null);
  const [gameId, setGameId] = useState<number>(typeof initialSession?.gameId === 'number' ? initialSession.gameId : 0);
  const [player, setPlayer] = useState<Player | null>(
    typeof initialSession?.playerId === 'number' && initialSession?.playerName && initialSession?.playerAvatar
      ? { player_id: initialSession.playerId, name: initialSession.playerName, avatar: initialSession.playerAvatar }
      : null
  );
  const [ganadores, setGanadores] = useState<string[]>([]);

  const [asesino, setAsesino] = useState(null);
  const [complice, setComplice] = useState(null);

  // Nota: Ya inicializamos desde sesión en el primer render para evitar parpadeos.

  useEffect(() => {
    // 1. Conectar al WebSocket
    connectWebSocket();
    // 2. Handler que se ejecuta cuando llega el ws_id
    const handleWsId = (datos: any) => {
      if (datos?.ws_id) {
        setWsId(datos.ws_id);
        persistWsId(datos.ws_id);
        // 3. Intentar reconectar si hay datos guardados
        const sess = loadSession();
        if (sess?.gameId && sess?.playerId) {
          sendWebSocketMessage({ action: "reconnect", game_id: sess.gameId, player_id: sess.playerId } as any);
        }
      }
    };

    const revelarAsesino = (data) => {
      const asesinoObj = data.asesino;
      const compliceObj = data.complice;
      setAsesino(asesinoObj);
      if(data.complice) {
        setComplice(compliceObj);
      }
      setScreen("asesinoRevelado");
    }

    // 3. Escuchar el evento "ws_id" que manda el back
    on("websocket id", handleWsId);
    on("revelar_asesino", revelarAsesino);

    // 4. Reconnect feedback
    const handleReconnectError = (datos: any) => {
      console.error("reconnect_error:", datos);
      clearSession();
      setScreen("homepage");
      setGameId(0);
      setPlayer(null);
    };
    const handleReconnectState = (datos: any) => {
      // datos: { game: { id, state, ... }, player: { id, name, avatar, ... } }
      try {
        const g = datos?.game;
        const p = datos?.player;
        if (p?.id && p?.name && p?.avatar) {
          setPlayer({ player_id: p.id, name: p.name, avatar: p.avatar });
        }
        if (g?.id) setGameId(g.id);
        if (g?.state === "waiting") {
          setScreen("lobby");
        } else {
          setScreen("interfaz_partida");
        }
      } catch (e) {
        console.error("Error procesando reconnect_state:", e);
      }
    };
    on("reconnect_error", handleReconnectError);
    on("reconnect_state", handleReconnectState);

    // 5. Limpieza al desmontar
    return () => {
      off("websocket id", handleWsId);
      off("revelar_asesino", revelarAsesino);
      off("reconnect_error", handleReconnectError);
      off("reconnect_state", handleReconnectState);
    };
  }, []);

  useEffect(() => {
    if (wsId) {
    console.log("Estado actualizado, wsId ahora es:", wsId);
    }
  }, [wsId]);

  // Persistir pantalla actual ante cambios
  useEffect(() => {
    if (screen) persistScreen(screen);
  }, [screen]);

  const screenRender = () => {  
    switch(screen) {
      case "homepage":
        return <Homepage setScreen={setScreen} setGameId={setGameId}/>
      case "form_create_game":
        return <FormularioCrearPartida wsId = {wsId} setGameId={setGameId} setPlayer={setPlayer} setScreen={setScreen} />
      case "lobby":
        return <Lobby player={player} gameId={gameId} setScreen={setScreen} wsId={wsId}/>
      case "form_unirse_partida":
        return <FormularioUnirse wsId = {wsId} setPlayer={setPlayer} gameId={gameId} setScreen={setScreen}/>
      case "interfaz_partida":
        return <InterfazPartida setScreen={setScreen} gameId={gameId} player={player} setGanadores={setGanadores}/>;
      case "victory":
        return <PantallaVictoria ganadores={ganadores}/>;
      case "asesinoRevelado":
        return <PantallaRevelarAsesino asesino={asesino} complice={complice} setScreen={setScreen}/>
    }
  };

  return (
    <>
      <div className='App'>{screenRender()}</div>
    </>
  )
}

export default App