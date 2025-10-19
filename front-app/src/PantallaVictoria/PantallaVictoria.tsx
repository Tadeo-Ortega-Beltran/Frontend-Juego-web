import { useState, useEffect } from 'react';
import { on, off } from "../services/Websocket";
import './PantallaVictoria.css';
import murderer_escapes from "../assets/murderer_escapes.png";

function PantallaVictoria({ ganadores = []}: { ganadores: string[] }) {
  // HTML
  return (
    <div id='div_1'>
      <img id='imagen' src={murderer_escapes}></img>
      {/*MANEJO DE CASOS EN GANADORES*/}
      {ganadores.length === 0 ? (
        <p id="texto_ganadores">
          No hay ganadores en esta partida.
        </p>
      ) : ganadores.length === 1 ? (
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