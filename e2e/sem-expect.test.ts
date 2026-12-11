import { it } from "vitest";

// ERRO INTENCIONAL: teste sem expect para validar a regra vitest/expect-expect.
it("teste sem expect para validar o check de lint", () => {
  const resultado = 1 + 1;
  void resultado;
});
