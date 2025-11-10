import "./PantallaGanarDS.css";

function PantallaGanarDS({ asesino, complice, setScreen }) {
  return (
    <div className="GanarDS">
      <h1 className="TittleGanarDS">
        Todos Los Inocentes Estan En Desgracia Social!! <br /> Ganadores:
      </h1>

      <div className="contenedorAsesino">
        <div className="contenedorAsesino">
          <h2> Asesino </h2>
          <img className="avatarAsesino" src={`${asesino.avatar}`} />
          <h2 className="nombreAsesino">{asesino.name}</h2>
          <img className="cartaAsesino" src="/cartas/3.png" />
        </div>

        {complice && (
          <div className="asesinoComplice">
            <h2> Complice </h2>
            <img className="avatarAsesino" src={`${complice.avatar}`} />
            <h2 className="nombreAsesino">{complice.name}</h2>
            <img className="cartaAsesino" src="/cartas/4.png" />
          </div>
        )}
      </div>
      <button className="volverBtn" onClick={() => setScreen("homepage")}>
        Volver a la lista
      </button>
    </div>
  );
}

export default PantallaGanarDS;
