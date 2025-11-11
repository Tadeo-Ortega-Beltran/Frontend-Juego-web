import { describe, it, expect, vi, beforeEach } from "vitest";
import Api from "./Api";

describe("Api service", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  it("getData hace fetch con GET", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => [{ id: 1, name: "partida 1" }],
    });

    const data = await Api.getData("partidas");

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/partidas",
      expect.objectContaining({
        method: "GET",
        headers: { "Content-Type": "application/json" },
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
    expect(data).toBeNull();
  });

  it("deleteData hace fetch con DELETE y manda payload", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      text: async () => "",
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

  it("getData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ detail: "Error GET" })
    });

    await expect(Api.getData("error")).rejects.toThrow("Error GET");
  });

  it("postData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ detail: "Error POST" })
    });

    await expect(Api.postData("crear", { name: "x" })).rejects.toThrow("Error POST");
  });

  it("putData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ detail: "Error PUT" })
    });

    await expect(Api.putData("actualizar", { id: 1 })).rejects.toThrow("Error PUT");
  });

  it("deleteData lanza error si fetch falla", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ detail: "Error DELETE" })
    });

    await expect(Api.deleteData("eliminar", { id: 10 })).rejects.toThrow("Error DELETE");
  });
});
