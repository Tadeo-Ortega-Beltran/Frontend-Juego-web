import React, { useState } from 'react';
import './formularioUnirse.css';
import Api from "../services/Api";
import { persistGameAndPlayer, persistScreen } from "../services/Session";
import poirot from '../assets/avatar/poirot.png'
import marple from '../assets/avatar/marple.png'
import quin from '../assets/avatar/quin.png'
import tommy from '../assets/avatar/tommyberesford.png'
import brent from '../assets/avatar/brent.png'
import satter from '../assets/avatar/satterthwaite.png'

interface FormularioUnirseProps {
    wsId: string | null;
    gameId: number;
    setPlayer: React.Dispatch<React.SetStateAction<any>>;
    setScreen: React.Dispatch<React.SetStateAction<string>> | ((screen: string) => void);
}

const FormularioUnirse: React.FC<FormularioUnirseProps> = ({wsId, gameId, setPlayer, setScreen}) => {
    const [mostrarFormulario, setMostrarFormulario] = useState<boolean>(true);
    const [nombre, setNombre] = useState<string>('');
    const [fechaNacimiento, setFechaNacimiento] = useState<Date | null>(null);
    const[avatarSeleccionado, setAvatarSeleccionado] = useState<string>(poirot);
    // const[cargado, setCargado] = useState<boolean>(false);
    const [idJugador, _setIdJugador] = useState<number>(0);
    const [idGame, _setIdGame] = useState<number>(0);
    const [asesino, _setAsesino] = useState<boolean>(false);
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
    setAvatarSeleccionado(poirot);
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
    };

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // setCargado(true);

    const avatarFinal = avatarSeleccionado;
    try {
        const player = {
                player_id: idJugador,
                game_id: idGame,
                name: nombre,
                birthday: fechaNacimiento ? fechaNacimiento.toISOString().split('T')[0] : null,
                avatar: avatarFinal,
                murderer: asesino,
                accomplice: false,
            }
        const respuesta_unirse = await Api.postData(`unirse_partida/${gameId}/${wsId}`, player );
    let playerSet = {
                player_id: respuesta_unirse.player_id,
                name: respuesta_unirse.player_name,
                avatar: respuesta_unirse.avatar,
        }
        setPlayer(playerSet);
    // Persistir datos para reconexión
    persistGameAndPlayer(gameId, playerSet);
    persistScreen('lobby');
        setScreen('lobby');
        setMostrarFormulario(false);
        limpiarFormulario();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al unirse a partida');
    } finally {
        // setCargado(false);
    }
  };


  return (
    <div>
        
        {mostrarFormulario && (
            <div className="modal">
                <div className="modal-content">
                    <h2 className='titulo'>Unirse</h2>
                    <form onSubmit={handleSubmit} data-testid="form-unirse">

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

                        <div className='botones-formulario'>
                            <button type="submit">
                                Unirse
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}
    </div>
    );
};

export default FormularioUnirse;