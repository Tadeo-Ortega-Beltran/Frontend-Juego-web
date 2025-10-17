import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { describe, it, vi, beforeEach, expect } from "vitest";
import JugarSet from "./JugarSet";
import Api from "../services/Api";

vi.mock("../services/Api", () => ({
  __esModule: true,
  default: { putData: vi.fn() },
}));

describe("JugarSet", () => {
  let selectedCards: number[];
  let selectedDescription: string[];
  let myCards: { card_id: number }[];
  let setSelectedCards: (cards: number[]) => void;
  let setSelectedDescription: (desc: string[]) => void;
  let setMyCards: (cards: { card_id: number }[]) => void;
  let setDescarteCompleto: (flag: boolean) => void;

  beforeEach(() => {
    vi.clearAllMocks();
    selectedCards = [1, 2, 3];
    selectedDescription = ["7", "7", "7"];
    myCards = [{ card_id: 1 }, { card_id: 2 }, { card_id: 3 }];

    setSelectedCards = vi.fn((cards) => (selectedCards = cards));
    setSelectedDescription = vi.fn((desc) => (selectedDescription = desc));
    setMyCards = vi.fn((cards) => (myCards = cards));
    setDescarteCompleto = vi.fn();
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
      />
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
      />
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
        />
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
        />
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
        />
    );

    const button = await screen.findByRole("button", { name: /Jugar Set/i });
    expect(button).toBeDisabled();
  });

});
