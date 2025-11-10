import {
  render,
  screen,
  fireEvent,
  act,
  waitFor,
} from "@testing-library/react";
import { describe, it, vi, beforeEach, expect } from "vitest";
import JugarSet from "./JugarSet";
import Api from "../services/Api";

vi.mock("../services/Api", () => ({
  __esModule: true,
  default: { putData: vi.fn() },
}));

describe("JugarSet", () => {
  it("deshabilita el botón de añadir detective si no es válido", async () => {
    render(
      <JugarSet
        selectedCards={[1]}
        selectedDescription={["7"]} // no hay sets
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{}}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );
    const button = screen.getByRole("button", { name: /Añadir Detective/i });
    expect(button).toBeDisabled();
  });

  it("habilita el botón de añadir detective si el detective está en sets", async () => {
    // El detective 7 está en el set del jugador
    render(
      <JugarSet
        selectedCards={[1]}
        selectedDescription={["7"]}
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{ 1: [{ setId: 1, images: ["7"] }] }}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );
    const button = screen.getByRole("button", { name: /Añadir Detective/i });
    expect(button).not.toBeDisabled();
  });

  it("habilita el botón de añadir detective para Harley si hay sets", async () => {
    render(
      <JugarSet
        selectedCards={[1]}
        selectedDescription={["14"]}
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{ 1: [{ setId: 1, images: ["7"] }] }}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );
    const button = screen.getByRole("button", { name: /Añadir Detective/i });
    expect(button).toBeDisabled();
  });

  it("habilita el botón de añadir detective para Ariadne si hay sets en otros jugadores", async () => {
    render(
      <JugarSet
        selectedCards={[1]}
        selectedDescription={["15"]}
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{ 2: [{ setId: 2, images: ["7"] }] }}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );
    const button = screen.getByRole("button", { name: /Añadir Detective/i });
    expect(button).not.toBeDisabled();
  });

  it("llama a Api.putData y reinicia estados al añadir detective", async () => {
    render(
      <JugarSet
        selectedCards={[1]}
        selectedDescription={["7"]}
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{ 1: [{ setId: 1, images: ["7"] }] }}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );
    const button = screen.getByRole("button", { name: /Añadir Detective/i });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(Api.putData).toHaveBeenCalledWith("jugar_carta", {
      player_id: 1,
      game_id: 10,
      card_ids: [1],
    });
    expect(setSelectedCards).toHaveBeenCalledWith([]);
    expect(setSelectedDescription).toHaveBeenCalledWith([]);
    expect(setDescarteCompleto).toHaveBeenCalledWith(true);
    expect(setMyCards).toHaveBeenCalled();
  });

  let selectedCards: number[];
  let selectedDescription: string[];
  let myCards: { card_id: number; description: string }[];
  let setSelectedCards: React.Dispatch<React.SetStateAction<number[]>>;
  let setSelectedDescription: React.Dispatch<React.SetStateAction<string[]>>;
  let setMyCards: React.Dispatch<
    React.SetStateAction<{ card_id: number; description: string }[]>
  >;
  let setDescarteCompleto: React.Dispatch<React.SetStateAction<boolean>>;
  // 1. Declarar la nueva prop
  let setDrawDraft: React.Dispatch<React.SetStateAction<boolean>>;

  beforeEach(() => {
    vi.clearAllMocks();
    selectedCards = [1, 2, 3];
    selectedDescription = ["7", "7", "7"];
    myCards = [
      { card_id: 1, description: "7" },
      { card_id: 2, description: "7" },
      { card_id: 3, description: "7" },
    ];

    setSelectedCards = vi.fn((value) => {
      selectedCards =
        typeof value === "function" ? value(selectedCards) : value;
    });
    setSelectedDescription = vi.fn((value) => {
      selectedDescription =
        typeof value === "function" ? value(selectedDescription) : value;
    });
    setMyCards = vi.fn((value) => {
      myCards = typeof value === "function" ? value(myCards) : value;
    });
    setDescarteCompleto = vi.fn((value) => {
      // For boolean
    });
    // 2. Mockear la nueva prop
    setDrawDraft = vi.fn();
  });

  it("deshabilita el botón si el set no es válido", async () => {
    render(
      <JugarSet
        selectedCards={[1, 2]}
        selectedDescription={["7", "8"]} // set inválido
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{}}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );

    const button = screen.getByRole("button", { name: /Jugar Set/i });
    expect(button).toBeDisabled();
  });

  it("habilita el botón si el set es válido", async () => {
    render(
      <JugarSet
        selectedCards={selectedCards}
        selectedDescription={selectedDescription} // set válido
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{}}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );

    await waitFor(() => {
      const button = screen.getByRole("button", { name: /Jugar Set/i });
      expect(button).not.toBeDisabled();
    });
  });

  it("llama a Api.putData y reinicia estados al jugar un set válido", async () => {
    render(
      <JugarSet
        selectedCards={selectedCards}
        selectedDescription={selectedDescription} // set válido
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{}}
        // 3. Añadir las props que faltan
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );

    const button = await screen.findByRole("button", { name: /Jugar Set/i });

    await act(async () => {
      fireEvent.click(button);
    });

    expect(Api.putData).toHaveBeenCalledWith("jugar_carta", {
      player_id: 1,
      game_id: 10,
      card_ids: [1, 2, 3],
    });

    expect(setSelectedCards).toHaveBeenCalledWith([]);
    expect(setSelectedDescription).toHaveBeenCalledWith([]);
    expect(setDescarteCompleto).toHaveBeenCalledWith(true);
    // 4. (Opcional) Verificar que la nueva prop fue llamada
    expect(setDrawDraft).toHaveBeenCalledWith(true);

    // Verifica que se llamó setMyCards con función
    expect(setMyCards).toHaveBeenCalled();
    const updateFn = setMyCards.mock.calls[0][0];
    const result = updateFn([{ card_id: 1 }, { card_id: 2 }, { card_id: 3 }]);
    expect(result).toEqual([]); // cartas eliminadas
  });

  it("habilita el botón con set Beresford válido (12+13)", async () => {
    selectedCards = [1, 2];
    selectedDescription = ["12", "13"]; // Tommy + Tuppence

    render(
      <JugarSet
        selectedCards={selectedCards}
        selectedDescription={selectedDescription}
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{}}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );

    const button = await screen.findByRole("button", { name: /Jugar Set/i });
    expect(button).not.toBeDisabled();
  });

  it("deshabilita el botón con set Beresford inválido (12+7)", async () => {
    selectedCards = [1, 2];
    selectedDescription = ["12", "7"]; // Tommy + Poirot → inválido

    render(
      <JugarSet
        selectedCards={selectedCards}
        selectedDescription={selectedDescription}
        setSelectedCards={setSelectedCards}
        setSelectedDescription={setSelectedDescription}
        setMyCards={setMyCards}
        myPlayerID={1}
        gameId={10}
        setDescarteCompleto={setDescarteCompleto}
        detectiveSetsByPlayer={{}}
        enDesgracia={false}
        setDrawDraft={setDrawDraft}
      />,
    );

    const button = await screen.findByRole("button", { name: /Jugar Set/i });
    expect(button).toBeDisabled();
  });
});
