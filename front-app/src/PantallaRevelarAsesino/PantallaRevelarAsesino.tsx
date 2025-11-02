import { useState, useEffect } from "react";
import "./PantallaRevelarAsesino.css";
import { on, off } from "../services/Websocket";

function PantallaRevelarAsesino () {
  const [asesino, setAsesino] = useState(null);
  const [complice, setComplice] = useState(null);
  const [pantallaRevelar, setPantallaRevelar] = useState(true);

  useEffect(() => {
    
    const revelarAsesino = (data) => {
      const asesinoObj = data.asesino;
      const compliceObj = data.complice;
      setAsesino(asesinoObj);
      if(data.complice) {
        setComplice(compliceObj);
      }
    }

    on("revelar_asesino", revelarAsesino);

    return () => {
      off("revelar_asesino", revelarAsesino);
    }
  }, []);

  return (
    <div className="RevelarAsesino">
      <h1 className="TittleRevelarAsesino"> El Asesino fue descubierto!!! </h1>

      <div className="asesinoComplice">  
        <div className="contenedorAsesino">
          <img className="avatarAsesino" src={`${asesino.avatar}`} />
          <h2 className="nombreAsesino">{asesino.name}</h2>
          <img className="cartaAsesino" src="/cartas/3.png" />
        </div>
        
        { complice && (
          <div className="contenedorAsesino">
            <img className="avatarAsesino" src={`${complice.avatar}`} />
            <h2 className="nombreAsesino">{complice.name}</h2>
            <img className="cartaAsesino" src="/cartas/4.png" />
          </div>
        )} 
      </div>
    </div>
  );
}

export default PantallaRevelarAsesino;