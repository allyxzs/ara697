import assert from "node:assert/strict";
import { test } from "node:test";
import { rodarDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo é determinística e não vaza segredo", () => {
  const a = rodarDemo().linhas.join("\n");
  const b = rodarDemo().linhas.join("\n");
  assert.equal(a, b);
  assert.match(a, /total: 11 mensagens \(5 pedidos, 5 respostas, 1 aviso\)/);
  assert.equal(a.includes("segredo-que-nao-vaza"), false);
  assert.match(a, /"token":"\*\*\*"/);
});

test("gráfico é determinístico e cita os agentes", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  assert.match(svg, /697 Ponte de Agentes/);
  assert.match(svg, /698 Barramento de Eventos/);
});
