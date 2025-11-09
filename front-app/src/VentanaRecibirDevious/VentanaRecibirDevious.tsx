import { useEffect, useRef, useState } from "react";
import { on, off } from "../services/Websocket";

export default function VentanaRecibirDevious({ myPlayerID, isOpen, onCerrar }: { myPlayerID: string, isOpen: boolean, onCerrar: () => void }) {
 	
	const payloadRef = useRef<any>(null);

	useEffect(() => {
    const handler = (data: any) => {
      const p = data.datos ?? data;
      payloadRef.current = p;
    };
    on("carta_devious_enviada", handler);
    return () => {
      off("carta_devious_enviada", handler);
    };
  }, []);

	if (!isOpen || !payloadRef.current) return null;

	const esPropio = myPlayerID === payloadRef.current.to_player_name;
    return (
    <div className="ventana-devious">
        <h2>
        {esPropio
            ? "Has recibido una carta Devious"
            : `El jugador ${payloadRef.current.to_player_name} ha recibido una carta Devious`}
        </h2>
        <p>De: Jugador {payloadRef.current.from_player_name}</p>
        <p>Carta ID: {payloadRef.current.card_id}</p>
        <img src={`/cartas/${payloadRef.current.card_id}.png`} />
        <button onClick={() => onCerrar()}>Cerrar</button>
    </div>
    );
}
