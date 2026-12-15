import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

function rodar(...args: string[]): string {
  return execFileSync("node", ["src/main.ts", ...args], { encoding: "utf-8" });
}

test("CLI demo, grafico, delegar no exemplo e --version", () => {
  assert.match(rodar("demo"), /ARA 697 · Ponte de Agentes/);
  assert.match(rodar("grafico"), /^<svg /);
  assert.match(rodar("--version"), /ara697 1\.0\.0/);
  const saida = rodar("delegar", "exemplo/delegacao.json");
  assert.match(saida, /mesa montada: 4 agentes/);
  assert.match(saida, /total: 6 mensagens/);
});
