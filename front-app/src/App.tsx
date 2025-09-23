import { useState, useEffect } from 'react';
import { connectWebSocket, subscribe, unsubscribe } from './services/Websocket';
import InterfazPartida from './interfaz_partida/InterfazPartida';
import PantallaVictoria from './interfaz_partida/PantallaVictoria'
import './App.css';

function App() {
  // constantes
  const [screen, setScreen] = useState("victory"); // constante que aloja que pantalla se debe mostrar
  const [playerId, setPlayerId] = useState<string | null>(null); // constante que aloja el playerID y comienza en null 
  const [ganador, setGanador] = useState<string>(""); // constante que a los ganadores

  // previsualización: SOLO PARA TESTEO
  useEffect(() => {
    setScreen('victory');
    setGanador("Valentín");
  }, []); // solo se ejecuta una vez al montar


  // manejo de Eventos WS
  useEffect(() => {
    connectWebSocket();

    const handleWSMessage = (data: any) => {
      if (data.type === "jugador_entro" && data.payload?.player_id) { // para conseguir el id del player
        setPlayerId(data.payload.player_id);
      }
      if (data.type === "partida_termino") {
      setScreen('victory');
      setGanador(data.payload.player_id);
      }
      // Puedes guardar más datos del jugador si lo necesitas
    };

    subscribe(handleWSMessage);
    return () => unsubscribe(handleWSMessage);
  }, []);

  // manejador de pantallas
  const screenRender = () => {
    switch(screen) {
      case 'partida_iniciada':
        return playerId ? <InterfazPartida miPlayerId={playerId}/> : <p>Esperando...</p>

      case 'victory':
        return <PantallaVictoria ganador={ganador} />

      default:
        return <p>Pantalla desconocida</p>
    }
  };

  return (
    <div>
      {screenRender()}
    </div>
  );
}

export default App;