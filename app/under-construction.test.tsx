import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import UnderConstruction from "./under-construction";

describe("UnderConstruction", () => {
  it("mostra o total de conteúdos formatado", () => {
    const html = renderToStaticMarkup(<UnderConstruction total={1234} />);

    expect(html).toContain("Em Construção");
    expect(html).toContain("1.234");
  });

  it("mostra um aviso quando o total não está disponível", () => {
    const html = renderToStaticMarkup(<UnderConstruction total={null} />);

    expect(html).toContain(
      "Não foi possível carregar o total de conteúdos no momento.",
    );
  });
});
