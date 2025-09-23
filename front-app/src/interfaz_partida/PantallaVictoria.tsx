// import { useState, useEffect } from 'react';
import styles from './PantallaVictoria.module.css';
import murderer_escapes from "../assets/murderer_escapes.png";

type PantallaVictoriaProps = {
  ganador: string;
};

function PantallaVictoria({ ganador } : PantallaVictoriaProps) {
  return (
    <div id='div_1'>
      <div id='div_2'>
        <img src={murderer_escapes}></img>
        <p>El asesino fue: {ganador}</p>
      </div>
    </div>
  );
}

export default PantallaVictoria;