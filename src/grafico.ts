// grafico.ts — SVG determinístico: mensagens por agente na demo.
import { rodarDemo } from "./demo.ts";

function esc(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function gerarGrafico(): string {
  const { ponte } = rodarDemo();
  const dados = ponte.metricas().porAgente;
  const largura = 760;
  const altura = 90 + dados.length * 44;
  const maximo = Math.max(...dados.map((d) => d.enviadas + d.recebidas), 1);
  const linhas = dados.map((d, i) => {
    const y = 70 + i * 44;
    const total = d.enviadas + d.recebidas;
    const w = Math.round((total / maximo) * 380);
    return [
      `<text x="24" y="${y + 16}" font-family="monospace" font-size="14" fill="#3b2f23">${d.numero} ${esc(d.nome)}</text>`,
      `<rect x="330" y="${y}" width="${w}" height="20" rx="9" fill="#b5533c"/>`,
      `<rect x="330" y="${y}" width="${Math.round((d.enviadas / maximo) * 380)}" height="20" rx="9" fill="#31556e"/>`,
      `<text x="${338 + w}" y="${y + 16}" font-family="monospace" font-size="13" fill="#3b2f23">${total} (↑${d.enviadas} ↓${d.recebidas})</text>`,
    ].join("\n");
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">`,
    `<rect width="${largura}" height="${altura}" fill="#f4ead8"/>`,
    `<text x="24" y="36" font-family="Georgia,serif" font-size="21" fill="#3b2f23">ARA 697 · conversa na mesa redonda (demo)</text>`,
    `<text x="24" y="56" font-family="monospace" font-size="12" fill="#6b5a44">azul = enviadas · terracota = recebidas · telefones de lata e barbante</text>`,
    ...linhas,
    `</svg>`,
    ``,
  ].join("\n");
}
