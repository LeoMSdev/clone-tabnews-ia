import { afterEach, describe, expect, it, vi } from "vitest";

import Home from "./page";
import UnderConstruction from "./under-construction";

describe("Home", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("repassa o total de conteúdos da API para a página", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          headers: { "x-pagination-total-rows": "1234" },
        }),
      ),
    );

    const element = await Home();

    expect(element.type).toBe(UnderConstruction);
    expect(element.props).toEqual({ total: 1234 });
  });

  it("usa total nulo quando a API falha", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const element = await Home();

    expect(element.props).toEqual({ total: null });
  });
});
