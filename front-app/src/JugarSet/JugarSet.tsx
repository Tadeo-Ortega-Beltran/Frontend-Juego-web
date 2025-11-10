import { useState, useEffect } from "react";
import type { DetectiveSetInfo } from "../interfaz_partida/InterfazPartida";
import "./JugarSet.css";
import Api from "../services/Api";
import type { Card } from "../interfaz_partida/InterfazPartida";

const setRules: Record<string, number> = {
  "7": 3, // Poirot
  "8": 3, // Marple
  "9": 2, // Satterthwaite
  "10": 2, // Pyne
  "11": 2, // Lady Eileen
  "12": 2, // Tommy Beresford
  "13": 2, // Tuppence Beresford
  // "15": 1, // Ariadne Oliver
};

function validarSet(selected: string[]): boolean {
  if (selected.length === 0) return false;

  const counts: Record<string, number> = {};
  selected.forEach((desc) => (counts[desc] = (counts[desc] || 0) + 1));

  const harley = counts["14"] || 0;
  const tommy = counts["12"] || 0;
  const tuppence = counts["13"] || 0;
  const beresfordTotal = tommy + tuppence;

  // CASO ESPECIAL: Beresford (12 y 13)
  if (beresfordTotal > 0) {
    // No se permiten otros personajes fuera de 12, 13 o 14
    const otros = Object.keys(counts).filter(
      (d) => !["12", "13", "14"].includes(d),
    );
    if (otros.length > 0) return false;

    // No puede haber más de 2 cartas en total
    if (selected.length > 2) return false;

    // Casos válidos:
    // (12 + 13), (12 + 12), (13 + 13), (12 + 14), (13 + 14)
    if (beresfordTotal === 2 || (beresfordTotal === 1 && harley === 1))
      return true;

    return false;
  }

  // CASO GENERAL: personajes normales (7 a 11)
  const normales = Object.keys(counts).filter(
    (d) => setRules[d] && d !== "12" && d !== "13",
  );

  // Si hay más de un tipo de personaje normal → inválido
  if (normales.length !== 1) return false;

  const tipo = normales[0];
  const requeridas = setRules[tipo];
  const cantidad = counts[tipo];

  // Verifica que NO haya cartas ajenas (eventos)
  const permitidas = [tipo, "14"]; // tipo principal + Harley
  const extras = Object.keys(counts).filter((d) => !permitidas.includes(d));
  if (extras.length > 0) return false;

  // No se puede tener más cartas de las necesarias
  if (cantidad + harley > requeridas) return false;

  // Harley puede completar el set
  return cantidad + harley === requeridas;
}

function validarDetective(
  selected: string[],
  detectiveSetsByPlayer: Record<number, DetectiveSetInfo[]>,
  myPlayerID: number,
): boolean {
  if (selected.length !== 1) return false;
  const c_ID = selected[0];
  const sets = detectiveSetsByPlayer[myPlayerID] ?? [];

  // Si es un detective normal [7, 13]
  if (/^(7|8|9|10|11|12|13)$/.test(c_ID)) {
    // Caso especial: c_ID es 12 y hay sets con 13, o c_ID es 13 y hay sets con 12
    if (c_ID === "12" && sets.some((set) => set.images.includes("13")))
      return true;
    if (c_ID === "13" && sets.some((set) => set.images.includes("12")))
      return true;
    // Caso normal
    return sets.some((set) => set.images.includes(c_ID));
  }

  // Si es Harley (14)
  if (c_ID === "14") {
    return false; //sets.length > 0;
  }

  // Si es Ariadne Oliver (15)
  if (c_ID === "15") {
    return Object.entries(detectiveSetsByPlayer).some(
      ([pid, sets]) => Number(pid) !== myPlayerID && sets.length > 0,
    );
  }

  return false;
}

function JugarSet({
  selectedDescription,
  selectedCards,
  setSelectedCards,
  setMyCards,
  setSelectedDescription,
  myPlayerID,
  gameId,
  setDescarteCompleto,
  detectiveSetsByPlayer,
  enDesgracia,
  setDrawDraft,
}: {
  selectedDescription: string[];
  selectedCards: number[];
  setSelectedCards: React.Dispatch<React.SetStateAction<number[]>>;
  setMyCards: React.Dispatch<React.SetStateAction<Card[]>>;
  setSelectedDescription: React.Dispatch<React.SetStateAction<string[]>>;
  myPlayerID: number;
  gameId: number;
  setDescarteCompleto: React.Dispatch<React.SetStateAction<boolean>>;
  detectiveSetsByPlayer: Record<number, DetectiveSetInfo[]>; // <-- nuevo tipo
  enDesgracia: boolean;
  setDrawDraft: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [isValid, setIsValid] = useState(false);
  const [isValidAddDetective, setIsValidAddDetective] = useState(false);

  useEffect(() => {
    setIsValid(validarSet(selectedDescription));
    setIsValidAddDetective(
      validarDetective(selectedDescription, detectiveSetsByPlayer, myPlayerID),
    );
  }, [selectedDescription, detectiveSetsByPlayer, myPlayerID]);

  const handleJugarSet = async () => {
    try {
      const request = {
        player_id: myPlayerID,
        game_id: gameId,
        card_ids: selectedCards,
      };
      setDrawDraft(true);
      const data = await Api.putData("jugar_carta", request);
      setSelectedCards([]);
      setSelectedDescription([]);
      setDescarteCompleto(true);

      // Elimina las cartas descartadas de la mano local
      setMyCards((prev) =>
        prev.filter((c) => !selectedCards.includes(c.card_id)),
      );
    } catch (err) {
      console.log("error al jugar set: ", err);
    }
  };

  const handleAddDetective = async () => {
    try {
      const request = {
        player_id: myPlayerID,
        game_id: gameId,
        card_ids: selectedCards,
      };
      const data = await Api.putData("jugar_carta", request);
      setSelectedCards([]);
      setSelectedDescription([]);
      setDescarteCompleto(true);

      // Elimina las cartas descartadas de la mano local
      setMyCards((prev) =>
        prev.filter((c) => !selectedCards.includes(c.card_id)),
      );
    } catch (err) {
      console.log("error al jugar set: ", err);
    }
  };

  return (
    <>
      <button
        className="JugarSet_btn"
        disabled={!isValid || enDesgracia}
        onClick={handleJugarSet}
      >
        Jugar Set
      </button>
      <button
        className="JugarSet_btn"
        disabled={!isValidAddDetective}
        onClick={handleAddDetective}
      >
        Añadir Detective
      </button>
    </>
  );
}

export default JugarSet;
