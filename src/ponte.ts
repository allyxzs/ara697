// ponte.ts — núcleo do ARA 697 Ponte de Agentes.
// Protocolo local de mensagens e delegação entre agentes ARA:
// envelope com remetente, destino, capacidade, TTL e correlação;
// registro de capacidades, fila por agente e simulação de delegação.
// Nada sai da máquina: a "conversa" é um modelo local e determinístico,
// e segredos na carga são mascarados antes de entrar no histórico.

export type TipoMensagem = "pedido" | "resposta" | "aviso";

export interface Agente {
  numero: number;
  nome: string;
  capacidades: string[];
}

export interface Envelope {
  id: string;
  de: number;
  para: number;
  tipo: TipoMensagem;
  capacidade: string;
  carga: Record<string, unknown>;
  criadoEm: string;
  ttlSegundos: number;
  correlacao?: string;
}

export interface ResultadoDelegacao {
  pedido: Envelope;
  resposta: Envelope;
  escolhido: number;
  motivo: string;
}

export class ErroPonte extends Error {}

const CHAVES_SECRETAS = /senha|token|secret|segredo|api[-_]?key|autoriza/i;

export function mascarar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(mascarar);
  if (valor && typeof valor === "object") {
    const saida: Record<string, unknown> = {};
    for (const [chave, v] of Object.entries(valor as Record<string, unknown>)) {
      saida[chave] = CHAVES_SECRETAS.test(chave) ? "***" : mascarar(v);
    }
    return saida;
  }
  return valor;
}

export function normalizarCapacidade(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-");
}

export class Ponte {
  private agentes = new Map<number, Agente>();
  private filas = new Map<number, Envelope[]>();
  private historico: Envelope[] = [];
  private sequencia = 0;

  registrar(agente: Agente): Agente {
    if (!Number.isInteger(agente.numero) || agente.numero < 100 || agente.numero > 999) {
      throw new ErroPonte(`número de agente inválido: ${agente.numero}`);
    }
    if (!agente.nome.trim()) throw new ErroPonte("agente sem nome");
    if (this.agentes.has(agente.numero)) {
      throw new ErroPonte(`agente ${agente.numero} já registrado na mesa`);
    }
    const limpo: Agente = {
      numero: agente.numero,
      nome: agente.nome.trim(),
      capacidades: [...new Set(agente.capacidades.map(normalizarCapacidade).filter(Boolean))],
    };
    if (limpo.capacidades.length === 0) {
      throw new ErroPonte(`agente ${agente.numero} sem capacidades declaradas`);
    }
    this.agentes.set(limpo.numero, limpo);
    this.filas.set(limpo.numero, []);
    return limpo;
  }

  listar(): Agente[] {
    return [...this.agentes.values()].sort((a, b) => a.numero - b.numero);
  }

  descobrir(capacidade: string): Agente[] {
    const alvo = normalizarCapacidade(capacidade);
    return this.listar().filter((a) => a.capacidades.includes(alvo));
  }

  tamanhoFila(numero: number): number {
    return this.filas.get(numero)?.length ?? 0;
  }

  filaDe(numero: number): Envelope[] {
    return [...(this.filas.get(numero) ?? [])];
  }

  mensagens(): Envelope[] {
    return [...this.historico];
  }

  private novoId(): string {
    this.sequencia += 1;
    return `msg-${String(this.sequencia).padStart(4, "0")}`;
  }

  enviar(entrada: {
    de: number;
    para: number;
    tipo?: TipoMensagem;
    capacidade: string;
    carga?: Record<string, unknown>;
    criadoEm?: string;
    ttlSegundos?: number;
    correlacao?: string;
  }): Envelope {
    const remetente = this.agentes.get(entrada.de);
    const destino = this.agentes.get(entrada.para);
    if (!remetente) throw new ErroPonte(`remetente ${entrada.de} não está na mesa`);
    if (!destino) throw new ErroPonte(`destino ${entrada.para} não está na mesa`);
    if (entrada.de === entrada.para) {
      throw new ErroPonte("agente não conversa consigo mesmo pela ponte");
    }
    const capacidade = normalizarCapacidade(entrada.capacidade);
    const tipo = entrada.tipo ?? "pedido";
    if (tipo === "pedido" && !destino.capacidades.includes(capacidade)) {
      throw new ErroPonte(
        `agente ${entrada.para} (${destino.nome}) não declara a capacidade "${capacidade}"`,
      );
    }
    const ttl = entrada.ttlSegundos ?? 300;
    if (!(ttl > 0)) throw new ErroPonte("ttlSegundos precisa ser positivo");
    const envelope: Envelope = {
      id: this.novoId(),
      de: entrada.de,
      para: entrada.para,
      tipo,
      capacidade,
      carga: mascarar(entrada.carga ?? {}) as Record<string, unknown>,
      criadoEm: entrada.criadoEm ?? "2026-12-15T13:00:00-03:00",
      ttlSegundos: ttl,
      ...(entrada.correlacao ? { correlacao: entrada.correlacao } : {}),
    };
    this.filas.get(entrada.para)!.push(envelope);
    this.historico.push(envelope);
    return envelope;
  }

  // Delegação: quem pede não precisa saber o número — a ponte escolhe
  // quem declara a capacidade, preferindo a fila mais curta (desempate
  // pelo menor número, para ser determinístico) e simula a resposta.
  delegar(entrada: {
    de: number;
    capacidade: string;
    carga?: Record<string, unknown>;
    criadoEm?: string;
  }): ResultadoDelegacao {
    const candidatos = this.descobrir(entrada.capacidade).filter(
      (a) => a.numero !== entrada.de,
    );
    if (candidatos.length === 0) {
      throw new ErroPonte(
        `nenhum agente na mesa declara "${normalizarCapacidade(entrada.capacidade)}"`,
      );
    }
    const escolhido = [...candidatos].sort(
      (a, b) => this.tamanhoFila(a.numero) - this.tamanhoFila(b.numero) || a.numero - b.numero,
    )[0];
    const pedido = this.enviar({
      de: entrada.de,
      para: escolhido.numero,
      capacidade: entrada.capacidade,
      carga: entrada.carga,
      criadoEm: entrada.criadoEm,
    });
    const resposta = this.processarProxima(escolhido.numero, entrada.criadoEm);
    if (!resposta) throw new ErroPonte("fila vazia logo após delegar (inesperado)");
    return {
      pedido,
      resposta,
      escolhido: escolhido.numero,
      motivo: `capacidade "${pedido.capacidade}" declarada; fila mais curta (${this.tamanhoFila(escolhido.numero)} pendente(s) após o atendimento)`,
    };
  }

  // Atendimento simulado: tira o próximo pedido da fila e devolve uma
  // resposta correlacionada, com o eco mascarado da carga.
  processarProxima(numero: number, criadoEm?: string): Envelope | null {
    const fila = this.filas.get(numero);
    if (!fila) throw new ErroPonte(`agente ${numero} não está na mesa`);
    const indice = fila.findIndex((m) => m.tipo === "pedido");
    if (indice < 0) return null;
    const [pedido] = fila.splice(indice, 1);
    const agente = this.agentes.get(numero)!;
    return this.enviar({
      de: numero,
      para: pedido.de,
      tipo: "resposta",
      capacidade: pedido.capacidade,
      carga: {
        resultado: `${agente.nome} atendeu "${pedido.capacidade}" (simulação local)`,
        eco: pedido.carga,
      },
      criadoEm: criadoEm ?? pedido.criadoEm,
      correlacao: pedido.id,
    });
  }

  metricas(): {
    agentes: number;
    mensagens: number;
    pedidos: number;
    respostas: number;
    avisos: number;
    porAgente: Array<{ numero: number; nome: string; enviadas: number; recebidas: number; fila: number }>;
    capacidades: Array<{ capacidade: string; agentes: number[] }>;
  } {
    const porCapacidade = new Map<string, number[]>();
    for (const agente of this.listar()) {
      for (const cap of agente.capacidades) {
        porCapacidade.set(cap, [...(porCapacidade.get(cap) ?? []), agente.numero]);
      }
    }
    return {
      agentes: this.agentes.size,
      mensagens: this.historico.length,
      pedidos: this.historico.filter((m) => m.tipo === "pedido").length,
      respostas: this.historico.filter((m) => m.tipo === "resposta").length,
      avisos: this.historico.filter((m) => m.tipo === "aviso").length,
      porAgente: this.listar().map((a) => ({
        numero: a.numero,
        nome: a.nome,
        enviadas: this.historico.filter((m) => m.de === a.numero).length,
        recebidas: this.historico.filter((m) => m.para === a.numero).length,
        fila: this.tamanhoFila(a.numero),
      })),
      capacidades: [...porCapacidade.entries()]
        .map(([capacidade, agentes]) => ({ capacidade, agentes }))
        .sort((a, b) => a.capacidade.localeCompare(b.capacidade)),
    };
  }
}

export function montarPonte(agentes: Agente[]): Ponte {
  const ponte = new Ponte();
  for (const agente of agentes) ponte.registrar(agente);
  return ponte;
}
