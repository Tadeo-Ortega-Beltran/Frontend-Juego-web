import { useState, useEffect } from "react";
import { connectWebSocket, on, off } from "./services/Websocket";
import Homepage from "./Homepage/Homepage";
import FormularioCrearPartida from "./FormularioCrearPartida/FormularioCrearPartida";
import Lobby from "./Lobby/Lobby";
import FormularioUnirse from "./FormularioUnirse/FormularioUnirse";
import InterfazPartida from "./interfaz_partida/InterfazPartida";
import "./App.css";
import PantallaVictoria from "./PantallaVictoria/PantallaVictoria";
import PantallaRevelarAsesino from "./PantallaRevelarAsesino/PantallaRevelarAsesino";
import PantallaGanarDS from "./PantallaGanarDS/PantallaGanarDS";

interface Player {
  player_id: number;
  name: string;
  avatar: string;
}

function App() {
  const [screen, setScreen] = useState("homepage");
  const [wsId, setWsId] = useState<string | null>(null);
  const [gameId, setGameId] = useState<number>(0);
  const [player, setPlayer] = useState<Player | null>(null);
  const [ganadores, setGanadores] = useState<string[]>([]);

  const [asesino, setAsesino] = useState(null);
  const [complice, setComplice] = useState(null);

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

    const revelarAsesino = (data) => {
      console.log("asesino:", data)
      const asesinoObj = data.asesino;
      const compliceObj = data.complice;
      setAsesino(asesinoObj);
      if (data.complice) {
        setComplice(compliceObj);
      }
      setScreen("asesinoRevelado");
    };

    const handleGanarDS = (data) => {
      const asesinoObj = data.asesino;
      const compliceObj = data.complice;
      setAsesino(asesinoObj);
      if (data.complice) {
        setComplice(compliceObj);
      }
      setScreen("ganarDesSoc");
    };

    // 3. Escuchar el evento "ws_id" que manda el back
    on("websocket id", handleWsId);
    on("revelar_asesino", revelarAsesino);
    on("victoria_desgracia_social", handleGanarDS);

    // 4. Limpieza al desmontar
    return () => {
      off("websocket id", handleWsId);
      off("revelar_asesino", revelarAsesino);
      off("victoria_desgracia_social", handleGanarDS);
    };
  }, [wsId, asesino, complice]);

  useEffect(() => {
    if (wsId) {
      console.log("Estado actualizado, wsId ahora es:", wsId);
    }
  }, [wsId]);

  const screenRender = () => {
    switch (screen) {
      case "homepage":
        return <Homepage setScreen={setScreen} setGameId={setGameId} />;
      case "form_create_game":
        return (
          <FormularioCrearPartida
            wsId={wsId}
            setGameId={setGameId}
            setPlayer={setPlayer}
            setScreen={setScreen}
          />
        );
      case "lobby":
        return (
          <Lobby
            player={player}
            gameId={gameId}
            setScreen={setScreen}
            wsId={wsId}
          />
        );
      case "form_unirse_partida":
        return (
          <FormularioUnirse
            wsId={wsId}
            setPlayer={setPlayer}
            gameId={gameId}
            setScreen={setScreen}
          />
        );
      case "interfaz_partida":
        return (
          <InterfazPartida
            setScreen={setScreen}
            gameId={gameId}
            player={player}
            setGanadores={setGanadores}
          />
        );

      case "victory":
        return <PantallaVictoria ganadores={ganadores} />;
      case "asesinoRevelado":
        return (
          <PantallaRevelarAsesino
            asesino={asesino}
            complice={complice}
            setScreen={setScreen}
          />
        );
      case "ganarDesSoc":
        return (
          <PantallaGanarDS
            asesino={asesino}
            complice={complice}
            setScreen={setScreen}
          />
        );
    }
  };

  return (
    <>
      <div className="App">{screenRender()}</div>
    </>
  );
}

export default App;
