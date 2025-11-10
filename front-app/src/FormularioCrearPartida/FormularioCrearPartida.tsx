import React, { useState } from 'react';
import './formularioCrearPartida.css';
import Api from "../services/Api";
import { persistGameAndPlayer, persistScreen } from "../services/Session";
import poirot from '../assets/avatar/poirot.png'
import marple from '../assets/avatar/marple.png'
import quin from '../assets/avatar/quin.png'
import tommy from '../assets/avatar/tommyberesford.png'
import brent from '../assets/avatar/brent.png'
import satter from '../assets/avatar/satterthwaite.png'

interface FormularioCrearPartidaProps {
    wsId: string | null;
    setScreen: React.Dispatch<React.SetStateAction<string>> | ((screen: string) => void);
    setGameId: React.Dispatch<React.SetStateAction<number>>;
    setPlayer: React.Dispatch<React.SetStateAction<any>>;
}

const FormularioCrearPartida: React.FC<FormularioCrearPartidaProps> = ( { wsId, setScreen, setGameId, setPlayer } ) => {
    const [mostrarFormulario, setMostrarFormulario] = useState<boolean>(true);
    const [nombre, setNombre] = useState<string>('');
    const [fechaNacimiento, setFechaNacimiento] = useState<Date | null>(null);
    const [minJugadores, setMinJugadores] = useState<number>(2);
    const [maxJugadores, setMaxJugadores] = useState<number>(6);
    const [avatarSeleccionado, setAvatarSeleccionado] = useState<string>(poirot);
    // const [cargado, setCargado] = useState<boolean>(false);
    const [idJugador, _setIdJugador] = useState<number>(0);
    const [idGame, _setIdGame] = useState<number>(0);
    const [asesino, _setAsesino] = useState<boolean>(false);
    const [cantJugadores, _setCantJugadores] = useState<number>(0);
    const [estado, _setEstado] = useState<string>('waiting');
    const [idHost, _setIdHost] = useState<number>(0);
    const [idTurno, _setIdTurno] = useState<number>(0);
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    const fechaHoyLocal = `${yyyy}-${mm}-${dd}`;


    const avatares = [poirot, marple, quin, tommy, brent, satter]

    const limpiarFormulario = () => {
    setMostrarFormulario(false);
    setNombre('');
    setFechaNacimiento(null);
    setMinJugadores(2);
    setMaxJugadores(6);
    setAvatarSeleccionado('');
    };

    const handleFechaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const valor = e.target.value;
        const fechaSeleccionada = new Date(valor);
        const fechaMinima = new Date("1920-01-01");
        const hoy = new Date();

        if (fechaSeleccionada < fechaMinima || fechaSeleccionada > hoy) {
        alert("La fecha de nacimiento debe estar entre 1920 y hoy.");
        return;
        }

        setFechaNacimiento(fechaSeleccionada);
};

    const seleccionarAvatar = (avatarUrl: string) => {
        setAvatarSeleccionado(avatarUrl);
        // console.log("avatar:", avatarSeleccionado);
    };

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // setCargado(true);
    
    const avatarFinal = avatarSeleccionado;
    //console.log("avatar final:", avatarFinal);
    try {
        const datosPartida = {
            
            game : {
                game_id: idGame,
                cant_players: cantJugadores,
                state: estado,
                max_players: maxJugadores,
                min_players: minJugadores,
                host_id: idHost,
                turn_player_id: idTurno
            },
            player : {
                player_id: idJugador,
                game_id: idGame,
                name: nombre,
                birthday: fechaNacimiento ? fechaNacimiento.toISOString().split('T')[0] : null,
                avatar: avatarFinal,
                murderer: asesino,
            }
            
        };
        const respuesta_partida = await Api.postData(`crear_partida/${wsId}`, datosPartida );
        //console.log("respuesta:", respuesta_partida);
        setGameId(respuesta_partida.game_id);
        const player_object = {
            player_id: respuesta_partida.player_id,
            name : respuesta_partida.player_name,
            avatar: respuesta_partida.avatar
        }
        setPlayer(player_object);
        // Persistir datos para reconexión
        persistGameAndPlayer(respuesta_partida.game_id, player_object);
        persistScreen("lobby");
        setMostrarFormulario(false);
        limpiarFormulario();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al crear partida');
    } finally {
        // setCargado(false);
    }
    setScreen("lobby");
  };


  return (
    <div>
        {mostrarFormulario && (
            <div className="modal">
                <div className="modal-content">
                    <h2 className='titulo'>Crear Partida</h2>
                    <form data-testid="form-partida" onSubmit={handleSubmit}>

                        <div className='campo-formulario'>
                            <label>
                                Nombre
                                <input 
                                    type="text"
                                    value={nombre}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNombre(e.target.value)}
                                    maxLength={20}
                                    required
                                />
                            </label>
                        </div>

                        <div className='campo-formulario'>
                            <label>
                                Fecha de nacimiento
                                <input 
                                    type="date"
                                    value={fechaNacimiento ? fechaNacimiento.toISOString().split('T')[0] : ''}
                                    onChange={handleFechaChange}
                                    min="1920-01-01"
                                    max={fechaHoyLocal}
                                    required
                                />
                            </label>
                        </div>

                        <div className='campo-formulario'>
                            <label>
                                Selecciona un avatar
                            </label>
                            <div className="contenedor-avatares">
                                {avatares.map((avatar, index) => (
                                    <div
                                        key={index}
                                        className={`avatar-item ${avatarSeleccionado === avatar ? 'avatar-seleccionado' : ''}`}
                                        onClick={() => seleccionarAvatar(avatar)}
                                    >
                                        <img src={avatar} alt={`Avatar ${index + 1}`} className='avatar-imagen'/>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className='campo-formulario'>
                            <label>
                                Mínimo de jugadores
                                <input 
                                    type="number"
                                    value={minJugadores}
                                    min={2}
                                    max={maxJugadores}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const nuevoMin = Number(e.target.value);
                                        if (nuevoMin >= 2 && nuevoMin <= maxJugadores) {
                                            setMinJugadores(nuevoMin);
                                        }
                                    }}
                                />
                            </label>
                        </div>

                        <div className='campo-formulario'>
                            <label>
                                Máximo de jugadores
                                <input 
                                    type="number"
                                    value={maxJugadores}
                                    min={minJugadores}
                                    max={6}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const nuevoMax = Number(e.target.value);
                                        if (nuevoMax >= minJugadores && nuevoMax <= 6) {
                                            setMaxJugadores(nuevoMax);
                                        }
                                    }}
                                />
                            </label>
                        </div>

                        <div className='botones-formulario'>
                            <button type="submit">
                                Crear
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}
    </div>
    );
};

export default FormularioCrearPartida;