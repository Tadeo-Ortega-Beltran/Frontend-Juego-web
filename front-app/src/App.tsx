import { useState, useEffect } from 'react'
import Homepage from './Homepage/Homepage'
import { connectWebSocket } from './services/Websocket';
import './App.css'

function App() {
  const [screen, setScreen] = useState("homepage");

  useEffect(() => {
    // Conectar WebSocket una sola vez al iniciar la app
    connectWebSocket();
  }, []);

  const screenRender = () => {  
    switch(screen) {
      case "homepage":
        return <Homepage setScreen={setScreen} />

      case "form_create_game":
        return "formulario crear partida"
    }
  };

  return (
    <>
      <div className='App'>{screenRender()}</div>
    </>
  )
}

export default App
