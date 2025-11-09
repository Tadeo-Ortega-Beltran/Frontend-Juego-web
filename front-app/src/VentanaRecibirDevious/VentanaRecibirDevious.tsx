import { useEffect, useState } from "react";
import { on, off } from "../services/Websocket";

export default function VentanaRecibirDevious({ myPlayerID }: { myPlayerID: string }) {
interface DeviousPayload {
	game_id: number;
	from_player_id: number;
	to_player_id: number;
	to_player_name: string;
	card_id: number;
	is_devious: boolean;
	to_player_hand: any;
}

	const [payload, setPayload] = useState<DeviousPayload | null>(null);
	const [show, setShow] = useState(false);

	useEffect(() => {
		const handler = (data: any) => {
			const p = data.datos ?? data;
			setPayload(p);
			setShow(true);
		};
		on("carta_devious_enviada", handler);
		return () => {
			off("carta_devious_enviada", handler);
		};
	}, []);

	if (!show || !payload) return null;

	// Si myPlayerID es igual a to_player_name
	if (myPlayerID === payload.to_player_name) {
		return (
			<div className="ventana-devious">
				<h2>¡Has recibido una carta Devious!</h2>
				<p>De: Jugador {payload.from_player_name}</p>
				<p>Carta ID: {payload.card_id}</p>
				<p>Tu nueva mano: {JSON.stringify(payload.to_player_hand)}</p>
				<button onClick={() => setShow(false)}>Cerrar</button>
			</div>
		);
	} else {
		return (
			<div className="ventana-devious">
				<h2>El jugador {payload.to_player_name} ha recibido una carta Devious</h2>
				<p>De: Jugador {payload.from_player_name}</p>
                <img src={`/cartas/${payload.card_id}.png`}/>
				<p>Carta ID: {payload.card_id}</p>
				<button onClick={() => setShow(false)}>Cerrar</button>
			</div>
		);
	}
}
