import "./Homepage.css";
import img_homepage from "../assets/homepage.png";
import GameList from "../GameList/GameList";

function Homepage( {setScreen, setGameId} ) {

    const setScreenFormCreateGame = () => {
        setScreen("form_create_game");
    }
    
    return (
    <div className="container_homepage">

        <div className="header_homepage">
            <div className="title_container_homepage">
                <h1 className="title_main_homepage">AGATHA CHRISTIE'S</h1>
                <h2 className="title_sub_homepage">DEATH ON THE CARDS</h2>
                <h1 className="title_main_large_homepage"></h1>
                <div className="title_underline_homepage"></div>
            </div>

            <img
                src={img_homepage}
                alt="Ilustración de partidas"
                className="img_homepage"
            />
        </div>

        {/* Botón para crear partida */}
        <button className="btn_crear_partida" onClick={setScreenFormCreateGame}>
            Crear partida
        </button>

        <div className="list_container">
            <h2 className="title_list">Partidas</h2>
            {/* Componente GameList */}
            <GameList setScreen={setScreen} setGameId={setGameId}/>
        </div>
    </div>
  );
}

export default Homepage;
