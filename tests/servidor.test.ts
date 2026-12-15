import assert from "node:assert/strict";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const porta = (servidor.address() as AddressInfo).port;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    servidor.close();
  }
}

test("health, demo, agentes e página da mesa redonda", async () => {
  await comServidor(async (base) => {
    const health = await (await fetch(`${base}/api/health`)).json() as any;
    assert.deepEqual(health, { ok: true, agente: "ara697", porta: 6970 });
    const demo = await (await fetch(`${base}/api/demo`)).json() as any;
    assert.equal(demo.metricas.mensagens, 11);
    const agentes = await (await fetch(`${base}/api/agentes`)).json() as any;
    assert.equal(agentes.agentes.length, 7);
    const pagina = await (await fetch(`${base}/`)).text();
    assert.match(pagina, /mesa redonda/);
    assert.match(pagina, /telefones de lata/);
    assert.equal((await fetch(`${base}/nada`)).status, 404);
  });
});

test("POST /api/delegar delega, mascara e recusa capacidade órfã", async () => {
  await comServidor(async (base) => {
    const r = await fetch(`${base}/api/delegar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ de: 600, capacidade: "eventos", carga: { token: "x" } }),
    });
    const corpo = await r.json() as any;
    assert.equal(r.status, 200);
    assert.equal(corpo.escolhido, 698);
    assert.equal(corpo.pedido.carga.token, "***");
    const recusa = await fetch(`${base}/api/delegar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ de: 600, capacidade: "voar" }),
    });
    assert.equal(recusa.status, 422);
  });
});
