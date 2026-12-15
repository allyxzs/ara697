// demo.ts — conversa determinística e offline entre agentes reais da
// família 6xx (números e nomes dos READMEs locais), data fixa.
import { montarPonte, type Agente, type Ponte } from "./ponte.ts";

export const DATA_DEMO = "2026-12-15T13:00:00-03:00";

export const AGENTES_DEMO: Agente[] = [
  { numero: 600, nome: "Orquestrador", capacidades: ["orquestrar", "workflow"] },
  { numero: 604, nome: "Webhooks Hub", capacidades: ["webhooks", "rotear"] },
  { numero: 622, nome: "Fila de Tarefas", capacidades: ["fila", "retry"] },
  { numero: 629, nome: "Central de Automações", capacidades: ["catalogo", "sondar"] },
  { numero: 697, nome: "Ponte de Agentes", capacidades: ["delegar", "descobrir"] },
  { numero: 698, nome: "Barramento de Eventos", capacidades: ["eventos", "replay"] },
  { numero: 699, nome: "Central Suprema de Automações", capacidades: ["catalogo", "constelacao"] },
];

export function rodarDemo(): { ponte: Ponte; linhas: string[] } {
  const ponte = montarPonte(AGENTES_DEMO);
  const linhas: string[] = [
    `ARA 697 · Ponte de Agentes — mesa redonda de ${AGENTES_DEMO.length} agentes (demo offline, ${DATA_DEMO})`,
  ];
  const pedidos: Array<{ de: number; capacidade: string; carga: Record<string, unknown> }> = [
    { de: 600, capacidade: "webhooks", carga: { origem: "formulario", token: "segredo-que-nao-vaza" } },
    { de: 600, capacidade: "fila", carga: { tarefa: "publicar-relatorio", tentativas: 3 } },
    { de: 697, capacidade: "eventos", carga: { topico: "pedido.criado" } },
    { de: 604, capacidade: "catalogo", carga: { pergunta: "quem sabe replay?" } },
    { de: 622, capacidade: "descobrir", carga: { capacidade: "replay" } },
  ];
  for (const pedido of pedidos) {
    const r = ponte.delegar({ ...pedido, criadoEm: DATA_DEMO });
    linhas.push(
      `${r.pedido.id} ${r.pedido.de} → ${r.escolhido} [${r.pedido.capacidade}] carga=${JSON.stringify(r.pedido.carga)}`,
      `${r.resposta.id} ${r.resposta.de} → ${r.resposta.para} resposta a ${r.resposta.correlacao}: ${String(r.resposta.carga.resultado)}`,
    );
  }
  ponte.enviar({
    de: 699, para: 697, tipo: "aviso", capacidade: "constelacao",
    carga: { aviso: "família 6xx completa: 99 agentes na constelação" }, criadoEm: DATA_DEMO,
  });
  const m = ponte.metricas();
  linhas.push(
    `aviso da Central Suprema registrado na fila do 697 (${ponte.tamanhoFila(697)} pendente)`,
    `total: ${m.mensagens} mensagens (${m.pedidos} pedidos, ${m.respostas} respostas, ${m.avisos} aviso) entre ${m.agentes} agentes`,
    "segredo da carga mascarado como *** antes de entrar no histórico",
  );
  return { ponte, linhas };
}
