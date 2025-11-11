import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";
import "./VotacionPYS.css";

function VotacionPYS({ myPlayerID, players }) {
  const [mostrarVotos, setMostrarVotos] = useState(false);
  const [mostrarResultados, setMostrarResultados] = useState(false);
  const [votosActuales, setVotosActuales] = useState({});
  const [totalVotos, setTotalVotos] = useState(0);
  const [ganadorId, setGanadorId] = useState(null);
  const [heVotado, setHeVotado] = useState(false);
  const [soyGanador, setSoyGanador] = useState(false);

  useEffect(() => {
    const handleElegirJugadorEvento = (data) => {
      // Cuando llega elegir_jugador_evento, resetear el estado de votación
      if (data.event_name === "point_your_suspicions_choose_player") {
        setHeVotado(false);
        setMostrarVotos(false);
        setMostrarResultados(false);
        setVotosActuales({});
        setTotalVotos(0);
        setGanadorId(null);
        setSoyGanador(false);
      }
    };

    const handleVotoActualizado = (data) => {
      // Actualizar contadores de votos
      setVotosActuales(data.counts);
      setTotalVotos(data.total_votes);

      // Si el votante soy yo, marcar que ya voté
      if (data.voter_id === myPlayerID) {
        setHeVotado(true);
      }

      // Solo mostrar el panel si ya voté
      if (heVotado || data.voter_id === myPlayerID) {
        setMostrarVotos(true);
      }
    };

    const handleResultados = (data) => {
      // Actualizar con los resultados finales
      setVotosActuales(data.counts);
      setGanadorId(data.winner_player_id);

      // Si soy el ganador, no mostrar el panel
      if (data.winner_player_id === myPlayerID) {
        setSoyGanador(true);
        setMostrarResultados(false);
      } else {
        setMostrarResultados(true);
      }

      setMostrarVotos(false);
    };

    const handleRevelarSecreto = () => {
      // Cuando se revela el secreto, cerrar todos los paneles
      setMostrarVotos(false);
      setMostrarResultados(false);
      setHeVotado(false);
      setVotosActuales({});
      setTotalVotos(0);
      setGanadorId(null);
      setSoyGanador(false);
    };

    on("elegir_jugador_evento", handleElegirJugadorEvento);
    on("pys_voto_actualizado", handleVotoActualizado);
    on("pys_resultados", handleResultados);
    on("revelar_secreto", handleRevelarSecreto);

    return () => {
      off("elegir_jugador_evento", handleElegirJugadorEvento);
      off("pys_voto_actualizado", handleVotoActualizado);
      off("pys_resultados", handleResultados);
      off("revelar_secreto", handleRevelarSecreto);
    };
  }, [myPlayerID, heVotado]);

  const getPlayerInfo = (playerId) => {
    const player = players.find((p) => p.player_id === playerId);
    return (
      player || {
        player_name: `Jugador ${playerId}`,
        player_avatar: "/avatars/default.png",
      }
    );
  };

  // Panel de votos actualizados (mientras se vota)
  // No mostrar si soy el ganador
  if (mostrarVotos && !mostrarResultados && !soyGanador) {
    const jugadoresConVotos = Object.entries(votosActuales)
      .map(([playerId, votos]) => ({
        playerId: Number(playerId),
        votos: votos as number,
        ...getPlayerInfo(Number(playerId)),
      }))
      .sort((a, b) => b.votos - a.votos);

    return (
      <div className="overlay-pys">
        <div className="panel-votos">
          <h2>Point Your Suspicions - Votación en Curso</h2>
          <p className="total-votos">Votos totales: {totalVotos}</p>

          <div className="lista-votos">
            {jugadoresConVotos.map(
              ({ playerId, votos, player_name, player_avatar }) => (
                <div key={playerId} className="voto-item">
                  <img
                    src={player_avatar}
                    alt={player_name}
                    className="avatar-voto"
                  />
                  <span className="nombre-voto">{player_name}</span>
                  <span className="contador-votos">
                    {votos} voto{votos !== 1 ? "s" : ""}
                  </span>
                </div>
              ),
            )}
          </div>

          <p className="mensaje-espera">Esperando a que todos voten...</p>
        </div>
      </div>
    );
  }

  // Panel de resultados finales
  if (mostrarResultados) {
    const ganador = getPlayerInfo(ganadorId);
    const jugadoresConVotos = Object.entries(votosActuales)
      .map(([playerId, votos]) => ({
        playerId: Number(playerId),
        votos: votos as number,
        ...getPlayerInfo(Number(playerId)),
      }))
      .sort((a, b) => b.votos - a.votos);

    return (
      <div className="overlay-pys">
        <div className="panel-resultados">
          <h2>Point Your Suspicions - Resultados</h2>

          <div className="ganador-section">
            <h3>Jugador más votado:</h3>
            <div className="ganador-card">
              <img
                src={ganador.player_avatar}
                alt={ganador.player_name}
                className="avatar-ganador"
              />
              <p className="nombre-ganador">{ganador.player_name}</p>
              <p className="votos-ganador">
                {votosActuales[ganadorId]} voto
                {votosActuales[ganadorId] !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <div className="resultados-completos">
            <h4>Resultados completos:</h4>
            {jugadoresConVotos.map(
              ({ playerId, votos, player_name, player_avatar }) => (
                <div
                  key={playerId}
                  className={`resultado-item ${playerId === ganadorId ? "es-ganador" : ""}`}
                >
                  <img
                    src={player_avatar}
                    alt={player_name}
                    className="avatar-resultado"
                  />
                  <span className="nombre-resultado">{player_name}</span>
                  <span className="votos-resultado">
                    {votos} voto{votos !== 1 ? "s" : ""}
                  </span>
                </div>
              ),
            )}
          </div>

          <p className="mensaje-revelacion">
            {ganador.player_name} debe revelar un secreto...
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export default VotacionPYS;
