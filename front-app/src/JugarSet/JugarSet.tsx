import { useState, useEffect } from "react";

const setRules: Record<string, number> = {
  "7": 3,  // Poirot
  "8": 3,  // Marple
  "9": 2,  // Satterthwaite
  "10": 2, // Pyne
  "11": 2, // Lady Eileen
  "12": 2, // Tommy Beresford
  "13": 2, // Tuppence Beresford
};

const specialCards: Record<string, string[]> = {
  "14": ["7","8","9","10","11","12","13"], // Harley Queen
};

function validarSet(selected: string[]): boolean {
  if (selected.length === 0) return false;

  const counts: Record<string, number> = {};
  selected.forEach(desc => counts[desc] = (counts[desc] || 0) + 1);

  // Caso Beresford (12+13)
  if ((counts["12"] || 0) + (counts["13"] || 0) > 0) {
    const beresfordTotal = (counts["12"] || 0) + (counts["13"] || 0);
    if (beresfordTotal === 2) {
      // Harley puede completarlo también
      const harleyCount = counts["14"] || 0;
      if (beresfordTotal + harleyCount > 2) return false;
      return true;
    } else if (beresfordTotal > 2) {
      return false;
    }
  }

  // Separar normales y especiales
  const normalCards = Object.keys(counts).filter(d => setRules[d] && d !== "12" && d !== "13");
  const specialCount = counts["14"] || 0;

  if (normalCards.length !== 1) return false;

  const normalType = normalCards[0];
  const needed = setRules[normalType];

  // Limitar la cantidad de Harley según la cantidad mínima del set
  const maxSpecialAllowed = needed - 1;
  const specialToUse = Math.min(specialCount, maxSpecialAllowed);

  const total = counts[normalType] + specialToUse;

  return total >= needed;
}



function JugarSet ({selectedDescription}) {
    const [isValid, setIsValid] = useState(false);

    useEffect(() => {
        setIsValid(validarSet(selectedDescription));
    }, [selectedDescription]);

    return(
        <div className="JugarSet">
            <button disabled={!isValid}>
                Jugar Set
            </button>
        </div>
    )
};




export default JugarSet;