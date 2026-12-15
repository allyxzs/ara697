// servidor.ts — HTTP só em 127.0.0.1:6970, biblioteca padrão do Node.
import { createServer, type Server } from "node:http";
import { AGENTES_DEMO, rodarDemo } from "./demo.ts";
import { ErroPonte, montarPonte } from "./ponte.ts";
import { pagina } from "./pagina.ts";

export const PORTA = 6970;

function json(res: import("node:http").ServerResponse, status: number, corpo: unknown): void {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(corpo));
}

export function criarServidor(): Server {
  const ponte = montarPonte(AGENTES_DEMO);
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(pagina());
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/health") {
      json(res, 200, { ok: true, agente: "ara697", porta: PORTA });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/demo") {
      const demo = rodarDemo();
      json(res, 200, { linhas: demo.linhas, metricas: demo.ponte.metricas() });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/agentes") {
      json(res, 200, { agentes: ponte.listar(), metricas: ponte.metricas() });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/delegar") {
      let corpo = "";
      req.on("data", (parte) => { corpo += parte; });
      req.on("end", () => {
        try {
          const entrada = JSON.parse(corpo || "{}");
          const r = ponte.delegar({
            de: Number(entrada.de),
            capacidade: String(entrada.capacidade ?? ""),
            carga: (entrada.carga ?? {}) as Record<string, unknown>,
          });
          json(res, 200, { escolhido: r.escolhido, motivo: r.motivo, pedido: r.pedido, resposta: r.resposta });
        } catch (erro) {
          json(res, erro instanceof ErroPonte ? 422 : 400, { erro: String((erro as Error).message) });
        }
      });
      return;
    }
    json(res, 404, { erro: "rota não encontrada" });
  });
}

export function servir(): Server {
  const servidor = criarServidor();
  servidor.listen(PORTA, "127.0.0.1", () => {
    console.log(`ARA 697 Ponte de Agentes em http://127.0.0.1:${PORTA} (só local)`);
  });
  return servidor;
}
