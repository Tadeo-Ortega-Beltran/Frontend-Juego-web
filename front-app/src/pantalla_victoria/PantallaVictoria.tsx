import { useState, useEffect } from 'react';
import { on, off } from "../services/Websocket";
import './PantallaVictoria.css';
import murderer_escapes from "../assets/murderer_escapes.png";




function PantallaVictoria() {

  const [ganadores, setGanadores] = useState<string[]>([]);

  // testing: set valores solo al montar
  useEffect(() => {
    setGanadores(["valentin", "emi"]);
  }, []);

  // OBTENER GANADORES
  useEffect(() => {
    // Handler para el evento partida_termino
    const handlePartidaTermino = (payload: any) => {
      // Extraer player_ids del payload:
      // Si las claves no son conocidas, extraemos todas excepto game_id y state
      const ganadoresIds = Object.keys(payload)
        .filter(key => key !== 'game_id' && key !== 'state')
        .map(key => payload[key]);

      setGanadores(ganadoresIds);
    };

    // Suscribirse al evento
    on("partida_termino", handlePartidaTermino);

    // Limpieza al desmontar
    return () => {
      off("partida_termino", handlePartidaTermino);
    };
  }, []);

  // HTML
  return (
    <div id='div_1'>
      <img id='imagen' src={murderer_escapes}></img>
      {/*MANEJO DE CASOS EN GANADORES*/}
      {ganadores.length === 1 ? (
        <p id="texto_ganadores">
          El asesino fue: <span id="texto_malos">{ganadores[0]}</span>
        </p>
      ) : (
        <p id="texto_ganadores">
          El asesino fue <span id="texto_malos">{ganadores[0]}</span> y su cómplice fue <span id="texto_malos">{ganadores[1]}</span>
        </p>
      )}
    </div>
  );
}

export default PantallaVictoria;