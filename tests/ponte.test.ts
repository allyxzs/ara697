import assert from "node:assert/strict";
import { test } from "node:test";
import { ErroPonte, mascarar, montarPonte, normalizarCapacidade } from "../src/ponte.ts";
import { AGENTES_DEMO } from "../src/demo.ts";

test("registro valida número, nome, capacidades e duplicidade", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  assert.equal(ponte.listar().length, 7);
  assert.throws(() => ponte.registrar({ numero: 600, nome: "Outro", capacidades: ["x"] }), ErroPonte);
  assert.throws(() => ponte.registrar({ numero: 42, nome: "Curto", capacidades: ["x"] }), ErroPonte);
  assert.throws(() => ponte.registrar({ numero: 650, nome: "Vazio", capacidades: [] }), ErroPonte);
});

test("descobrir normaliza acento, caixa e espaços", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  assert.equal(normalizarCapacidade("Catálogo "), "catalogo");
  assert.deepEqual(ponte.descobrir("CATÁLOGO").map((a) => a.numero), [629, 699]);
  assert.deepEqual(ponte.descobrir("inexistente"), []);
});

test("delegar escolhe fila mais curta e desempata pelo menor número", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  const primeira = ponte.delegar({ de: 600, capacidade: "catalogo" });
  assert.equal(primeira.escolhido, 629);
  assert.equal(primeira.resposta.correlacao, primeira.pedido.id);
  assert.equal(primeira.resposta.tipo, "resposta");
  // enche a fila do 629 com um aviso pendente e delega de novo: vai ao 699
  ponte.enviar({ de: 600, para: 629, tipo: "aviso", capacidade: "catalogo" });
  const segunda = ponte.delegar({ de: 600, capacidade: "catalogo" });
  assert.equal(segunda.escolhido, 699);
});

test("delegar sem candidato ou para si mesmo falha com explicação", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  assert.throws(() => ponte.delegar({ de: 600, capacidade: "teletransporte" }), /nenhum agente/);
  assert.throws(() => ponte.enviar({ de: 600, para: 600, capacidade: "workflow" }), /consigo mesmo/);
  assert.throws(() => ponte.enviar({ de: 600, para: 999, capacidade: "x" }), /não está na mesa/);
});

test("pedido exige capacidade declarada; aviso não", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  assert.throws(() => ponte.enviar({ de: 600, para: 604, capacidade: "fila" }), /não declara/);
  const aviso = ponte.enviar({ de: 600, para: 604, tipo: "aviso", capacidade: "fila" });
  assert.equal(aviso.tipo, "aviso");
  assert.equal(ponte.tamanhoFila(604), 1);
});

test("segredos da carga são mascarados recursivamente", () => {
  assert.deepEqual(
    mascarar({ token: "abc", aninhado: { senha: "x", ok: 1 }, lista: [{ apiKey: "k" }] }),
    { token: "***", aninhado: { senha: "***", ok: 1 }, lista: [{ apiKey: "***" }] },
  );
  const ponte = montarPonte(AGENTES_DEMO);
  const r = ponte.delegar({ de: 600, capacidade: "webhooks", carga: { token: "segredo" } });
  assert.equal(r.pedido.carga.token, "***");
  assert.equal(JSON.stringify(ponte.mensagens()).includes("segredo"), false);
});

test("processarProxima esvazia a fila e métricas conferem", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  ponte.enviar({ de: 600, para: 622, capacidade: "fila", carga: { tarefa: "a" } });
  const resposta = ponte.processarProxima(622);
  assert.equal(resposta?.de, 622);
  assert.equal(ponte.processarProxima(622), null);
  const m = ponte.metricas();
  assert.equal(m.mensagens, 2);
  assert.equal(m.pedidos, 1);
  assert.equal(m.respostas, 1);
  assert.ok(m.capacidades.some((c) => c.capacidade === "replay" && c.agentes[0] === 698));
});

test("ttl precisa ser positivo", () => {
  const ponte = montarPonte(AGENTES_DEMO);
  assert.throws(
    () => ponte.enviar({ de: 600, para: 622, capacidade: "fila", ttlSegundos: 0 }),
    /ttlSegundos/,
  );
});
