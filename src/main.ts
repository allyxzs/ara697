#!/usr/bin/env node
// main.ts — CLI do ARA 697 Ponte de Agentes.
import { readFileSync } from "node:fs";
import { rodarDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { montarPonte, type Agente } from "./ponte.ts";
import { servir } from "./servidor.ts";

const VERSAO = "ara697 1.0.0";

function uso(): string {
  return [
    "ARA 697 · Ponte de Agentes — agentes ARA conversando e delegando entre si",
    "",
    "uso: ara697 <comando>",
    "  demo                     conversa simulada determinística (offline)",
    "  delegar <arquivo.json>   monta a mesa do arquivo e delega os pedidos",
    "  grafico                  imprime o grafico.svg da demo",
    "  serve                    sobe a mesa redonda em 127.0.0.1:6970",
    "  --version                versão",
  ].join("\n");
}

function delegarArquivo(caminho: string): void {
  const dados = JSON.parse(readFileSync(caminho, "utf-8")) as {
    agentes: Agente[];
    pedidos: Array<{ de: number; capacidade: string; carga?: Record<string, unknown> }>;
  };
  const ponte = montarPonte(dados.agentes);
  console.log(`mesa montada: ${dados.agentes.length} agentes`);
  for (const pedido of dados.pedidos) {
    const r = ponte.delegar(pedido);
    console.log(`${r.pedido.id} ${r.pedido.de} → ${r.escolhido} [${r.pedido.capacidade}] ${r.motivo}`);
    console.log(`${r.resposta.id} resposta a ${r.resposta.correlacao}: ${String(r.resposta.carga.resultado)}`);
  }
  const m = ponte.metricas();
  console.log(`total: ${m.mensagens} mensagens entre ${m.agentes} agentes`);
}

const comando = process.argv[2];
try {
  if (comando === "demo") console.log(rodarDemo().linhas.join("\n"));
  else if (comando === "delegar" && process.argv[3]) delegarArquivo(process.argv[3]);
  else if (comando === "grafico") process.stdout.write(gerarGrafico());
  else if (comando === "serve") servir();
  else if (comando === "--version" || comando === "-v") console.log(VERSAO);
  else { console.log(uso()); if (comando && comando !== "--help") process.exitCode = 2; }
} catch (erro) {
  console.error(`erro: ${(erro as Error).message}`);
  process.exitCode = 1;
}
