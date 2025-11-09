import { useState, useEffect } from "react";
import "./JugarSet.css";
import Api from "../services/Api";

const setRules: Record<string, number> = {
  "7": 3,  // Poirot
  "8": 3,  // Marple
  "9": 2,  // Satterthwaite
  "10": 2, // Pyne
  "11": 2, // Lady Eileen
  "12": 2, // Tommy Beresford
  "13": 2, // Tuppence Beresford
  // "15": 1, // Ariadne Oliver
};


function validarSet(selected: string[]): boolean {
  if (selected.length === 0) return false;

  const counts: Record<string, number> = {};
  selected.forEach(desc => counts[desc] = (counts[desc] || 0) + 1);

  const harley = counts["14"] || 0;
  const tommy = counts["12"] || 0;
  const tuppence = counts["13"] || 0;
  const beresfordTotal = tommy + tuppence;

  // CASO ESPECIAL: Beresford (12 y 13)
  if (beresfordTotal > 0) {
    // No se permiten otros personajes fuera de 12, 13 o 14
    const otros = Object.keys(counts).filter(d => !["12", "13", "14"].includes(d));
    if (otros.length > 0) return false;

    // No puede haber más de 2 cartas en total
    if (selected.length > 2) return false;

    // Casos válidos:
    // (12 + 13), (12 + 12), (13 + 13), (12 + 14), (13 + 14)
    if (beresfordTotal === 2 || (beresfordTotal === 1 && harley === 1)) return true;

    return false;
  }

  // CASO GENERAL: personajes normales (7 a 11)
  const normales = Object.keys(counts).filter(d => setRules[d] && d !== "12" && d !== "13");

  // Si hay más de un tipo de personaje normal → inválido
  if (normales.length !== 1) return false;

  const tipo = normales[0];
  const requeridas = setRules[tipo];
  const cantidad = counts[tipo];

  // Verifica que NO haya cartas ajenas (eventos)
  const permitidas = [tipo, "14"]; // tipo principal + Harley
  const extras = Object.keys(counts).filter(d => !permitidas.includes(d));
  if (extras.length > 0) return false;

  // No se puede tener más cartas de las necesarias
  if (cantidad + harley > requeridas) return false;

  // Harley puede completar el set
  return cantidad + harley === requeridas;
}



function JugarSet ({selectedDescription, selectedCards, setSelectedCards, setMyCards,
                    setSelectedDescription, myPlayerID, gameId, setDescarteCompleto, enDesgracia }) {
    const [isValid, setIsValid] = useState(false);

    useEffect(() => {
        setIsValid(validarSet(selectedDescription));
    }, [selectedDescription]);

    const handleJugarSet = () => {
      try {
        const request = {
          player_id: myPlayerID,
          game_id: gameId,
          card_ids: selectedCards,
        }
        const data = Api.putData("jugar_carta", request );
        setSelectedCards([]);
        setSelectedDescription([]);
        setDescarteCompleto(true);

        // Elimina las cartas descartadas de la mano local
        setMyCards(prev => prev.filter(c => !selectedCards.includes(c.card_id)));

      } catch (err) {
        console.log("error al jugar set: ", err);
      }
    }

    return(
        <button className="JugarSet_btn" disabled={!isValid || enDesgracia} onClick={handleJugarSet}>
          Jugar Set
        </button>       
    );
};

export default JugarSet;