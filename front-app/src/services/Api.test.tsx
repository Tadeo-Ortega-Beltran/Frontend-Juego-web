import { describe, it, expect, vi, beforeEach } from "vitest";
import Api from "./Api";

describe("Api service", () => {
  // Antes de cada test, reseteamos fetch
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  it("getData hace fetch con GET", async () => {
    // Mock respuesta de fetch
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => [{ id: 1, name: "partida 1" }],
    });

    const data = await Api.getData("partidas");

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/partidas",
      expect.objectContaining({
        method: "GET",
        headers: { "Content-Type": "aplication/json" }, // Ojo acá: está mal escrito en el código
      })
    );

    expect(data).toEqual([{ id: 1, name: "partida 1" }]);
  });

  it("postData manda payload con POST", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const payload = { name: "test" };
    const data = await Api.postData("crear", payload);

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/crear",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );

    expect(data).toEqual({ success: true });
  });

  it("putData maneja respuesta vacía", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      text: async () => "",
    });

    const data = await Api.putData("actualizar", { id: 1 });

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/actualizar",
      expect.objectContaining({
        method: "PUT",
      })
    );

    expect(data).toBeNull();
  });

  it("deleteData hace fetch con DELETE y manda payload", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      text: async () => "", // Respuesta vacía → debe devolver null
    });

    const payload = { id: 10 };
    const data = await Api.deleteData("eliminar", payload);

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/eliminar",
      expect.objectContaining({
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );

    expect(data).toBeNull();
  });

  it("lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
    });

    await expect(Api.getData("error")).rejects.toThrow(
      "Network response was not ok"
    );
  });

  it("postData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({ ok: false });

    await expect(Api.postData("crear", { name: "x" })).rejects.toThrow(
      "Network response was not ok"
    );
  });

  it("putData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({ ok: false });

    await expect(Api.putData("actualizar", { id: 1 })).rejects.toThrow(
      "Network response was not ok"
    );
  });

  it("deleteData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({ ok: false });

    await expect(Api.deleteData("eliminar", { id: 10 })).rejects.toThrow(
      "Network response was not ok"
    );
  });

});
