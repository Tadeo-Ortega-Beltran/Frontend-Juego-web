import { useState, useEffect } from 'react'
import Homepage from './Homepage/Homepage'
import './App.css'

function App() {
  const [screen, setScreen] = useState("homepage");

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
