import React, { useState } from 'react';
import './formularioCrearPartida.css';
import Api from "../services/Api";

const FormularioCrearPartida: React.FC = () => {
    const [mostrarFormulario, setMostrarFormulario] = useState<boolean>(false);
    const [nombre, setNombre] = useState<string>('');
    const [fechaNacimiento, setFechaNacimiento] = useState<Date | null>(null);
    const [minJugadores, setMinJugadores] = useState<number>(2);
    const [maxJugadores, setMaxJugadores] = useState<number>(6);
    const [avatarSeleccionado, setAvatarSeleccionado] = useState<string>('images/avatar1.png');
    const [cargado, setCargado] = useState<boolean>(false);
    const [idJugador, setIdJugador] = useState<number>(0);
    const [idGame, setIdGame] = useState<number>(0);
    const [asesino, setAsesino] = useState<boolean>(false);
    const [cantJugadores, setCantJugadores] = useState<number>(0);
    const [estado, setEstado] = useState<string>('waiting');
    const [idHost, setIdHost] = useState<number>(0);

    const avatares = [
        'images/avatar1.png',
        'images/avatar2.png',
        'images/avatar3.png',
        'images/avatar4.png',
    ]

    const limpiarFormulario = () => {
    setMostrarFormulario(false);
    setNombre('');
    setFechaNacimiento(null);
    setMinJugadores(2);
    setMaxJugadores(6);
    setAvatarSeleccionado('images/avatar1.png');
    };

    const handleFechaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setFechaNacimiento(value ? new Date(value) : null);
  };

    const seleccionarAvatar = (avatarUrl: string) => {
        setAvatarSeleccionado(avatarUrl);
    };

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargado(true);

    try {
        const datosPartida = {
            
            game : {
                game_id: idGame,
                cant_players: cantJugadores,
                state: estado,
                max_players: maxJugadores,
                min_players: minJugadores,
                host_id: idHost
            },
            player : {
                player_id: idJugador,
                game_id: idGame,
                name: nombre,
                birthday: fechaNacimiento ? fechaNacimiento.toISOString().split('T')[0] : null,
                avatar: avatarSeleccionado,
                murderer: asesino,
            }
            
        };
        await Api.postData('crear_partida/${wsId}', datosPartida );
        setMostrarFormulario(false);
        limpiarFormulario();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al crear partida');
    } finally {
        setCargado(false);
    }
  };


  return (
    <div>
        <button className='boton-unirse' onClick={() => setMostrarFormulario(true)}>
            Crear
        </button>
        {mostrarFormulario && (
            <div className="modal">
                <div className="modal-content">
                    <h2 className='titulo'>Crear Partida</h2>
                    <form onSubmit={handleSubmit}>

                        <div className='campo-formulario'>
                            <label>
                                Nombre
                                <input 
                                    type="text"
                                    value={nombre}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNombre(e.target.value)}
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
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMinJugadores(Number(e.target.value))}
                                    min="2"
                                />
                            </label>
                        </div>

                        <div className='campo-formulario'>
                            <label>
                                Máximo de jugadores
                                <input 
                                    type="number"
                                    value={maxJugadores}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMaxJugadores(Number(e.target.value))}
                                    max="6"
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