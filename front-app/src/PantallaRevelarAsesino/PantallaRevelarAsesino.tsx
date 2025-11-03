import "./PantallaRevelarAsesino.css";


function PantallaRevelarAsesino ({asesino, complice, setScreen}) {

  return (
    <div className="RevelarAsesino">
      <h1 className="TittleRevelarAsesino"> El Asesino fue descubierto!!! </h1>

      <div className="asesinoComplice">  
        <div className="contenedorAsesino">
          <h2> Asesino </h2>
          <img className="avatarAsesino" src={`${asesino.avatar}`} />
          <h2 className="nombreAsesino">{asesino.name}</h2>
          <img className="cartaAsesino" src="/cartas/3.png" />
        </div>
        
        { complice && (
          <div className="contenedorAsesino">
            <h2> Complice </h2>
            <img className="avatarAsesino" src={`${complice.avatar}`} />
            <h2 className="nombreAsesino">{complice.name}</h2>
            <img className="cartaAsesino" src="/cartas/4.png" />
          </div>
        )} 
      </div>
      <button className="volverBtn" onClick={() => setScreen("homepage")}>Volver a la lista</button>
    </div>
  );
}

export default PantallaRevelarAsesino;