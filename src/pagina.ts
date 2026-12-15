// pagina.ts — mesa redonda de madeira com telefones de lata e barbante.
// Cada agente é uma lata ao redor da mesa; os barbantes (SVG) ligam quem
// conversa com quem. Sem CDN, sem fonte externa: tudo inline.
import { AGENTES_DEMO, rodarDemo } from "./demo.ts";

export function pagina(): string {
  const { ponte } = rodarDemo();
  const metricas = ponte.metricas();
  const cx = 340, cy = 300, raio = 215;
  const posicoes = AGENTES_DEMO.map((a, i) => {
    const ang = (i / AGENTES_DEMO.length) * Math.PI * 2 - Math.PI / 2;
    return { ...a, x: Math.round(cx + raio * Math.cos(ang)), y: Math.round(cy + raio * Math.sin(ang)) };
  });
  const porNumero = new Map(posicoes.map((p) => [p.numero, p]));
  const barbantes = ponte.mensagens()
    .filter((m) => m.tipo === "pedido")
    .map((m) => {
      const a = porNumero.get(m.de)!, b = porNumero.get(m.para)!;
      const mx = Math.round((a.x + b.x) / 2), my = Math.round((a.y + b.y) / 2) + 26;
      return `<path d="M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}" fill="none" stroke="#8a6d3b" stroke-width="2" stroke-dasharray="5 3"><title>${m.de} → ${m.para}: ${m.capacidade}</title></path>`;
    }).join("\n");
  const latas = posicoes.map((p) => `
    <g>
      <ellipse cx="${p.x}" cy="${p.y + 30}" rx="34" ry="8" fill="#00000022"/>
      <rect x="${p.x - 30}" y="${p.y - 26}" width="60" height="56" rx="7" fill="#c8ccd0" stroke="#7d838a" stroke-width="2"/>
      <ellipse cx="${p.x}" cy="${p.y - 26}" rx="30" ry="8" fill="#e8ebee" stroke="#7d838a" stroke-width="2"/>
      <rect x="${p.x - 30}" y="${p.y - 6}" width="60" height="17" fill="#b5533c"/>
      <text x="${p.x}" y="${p.y + 7}" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#fff7ea">${p.numero}</text>
      <text x="${p.x}" y="${p.y + 50}" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#3b2f23">${p.nome}</text>
      <text x="${p.x}" y="${p.y + 66}" text-anchor="middle" font-family="monospace" font-size="10" fill="#6b5a44">${p.capacidades.join(" · ")}</text>
    </g>`).join("\n");
  const opcoes = AGENTES_DEMO.map((a) => `<option value="${a.numero}">${a.numero} ${a.nome}</option>`).join("");
  const caps = metricas.capacidades.map((c) => `<option value="${c.capacidade}">${c.capacidade} (${c.agentes.join(", ")})</option>`).join("");
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 697 · Ponte de Agentes</title>
<style>
  body{margin:0;background:#2e241a;color:#3b2f23;font-family:Georgia,serif}
  header{padding:22px 28px 4px;color:#f4ead8}
  h1{margin:0;font-size:30px} header p{margin:6px 0 0;color:#d8c6a5;font-style:italic}
  main{display:flex;flex-wrap:wrap;gap:18px;padding:18px 28px 30px;align-items:flex-start}
  .mesa{background:radial-gradient(circle at 50% 42%,#a9743f,#7c5128 62%,#5d3c1e);border:10px solid #4a2f17;border-radius:50%;width:680px;height:600px;box-shadow:0 18px 40px #0009;flex:none}
  .painel{background:#f4ead8;border:2px solid #8a6d3b;border-radius:6px;padding:16px 18px;width:330px;box-shadow:0 10px 24px #0007}
  .painel h2{margin:0 0 10px;font-size:19px;border-bottom:1px dashed #8a6d3b;padding-bottom:6px}
  label{display:block;font-family:monospace;font-size:12px;margin:10px 0 3px;color:#6b5a44}
  select,input{width:100%;box-sizing:border-box;padding:7px;background:#fffaf0;border:1px solid #8a6d3b;border-radius:4px;font-family:monospace}
  button{margin-top:14px;width:100%;padding:10px;background:#b5533c;color:#fff7ea;border:2px solid #7e3826;border-radius:4px;font-family:Georgia,serif;font-size:16px;cursor:pointer}
  button:hover{background:#c4634c}
  pre{background:#2e241a;color:#f0e2c8;padding:11px;border-radius:4px;font-size:12px;white-space:pre-wrap;min-height:64px}
  .nota{font-size:13px;color:#6b5a44}
</style></head><body>
<header><h1>ARA 697 · Ponte de Agentes</h1>
<p>Agentes ARA conversando e delegando entre si — telefones de lata, barbante esticado, nenhum fio saindo da máquina.</p></header>
<main>
  <svg class="mesa" viewBox="0 0 680 600" role="img" aria-label="Mesa redonda com sete telefones de lata ligados por barbantes">
    <circle cx="340" cy="300" r="118" fill="#00000018"/>
    <text x="340" y="288" text-anchor="middle" font-family="Georgia,serif" font-size="17" fill="#f4ead8">mesa redonda</text>
    <text x="340" y="312" text-anchor="middle" font-family="monospace" font-size="12" fill="#e8d5ae">${metricas.mensagens} mensagens na demo · ${metricas.pedidos} delegações</text>
    ${barbantes}
    ${latas}
  </svg>
  <section class="painel">
    <h2>Puxar o barbante (delegar)</h2>
    <label for="de">quem pede</label><select id="de">${opcoes}</select>
    <label for="cap">capacidade procurada</label><select id="cap">${caps}</select>
    <label for="carga">carga (JSON, segredos são mascarados)</label>
    <input id="carga" value='{"tarefa":"exemplo","token":"nao-vaza"}'>
    <button id="delegar" type="button">Delegar pela ponte</button>
    <pre id="saida">A ponte escolhe quem declara a capacidade, com a fila mais curta.</pre>
    <p class="nota">Simulação local e determinística: nenhum agente de verdade é chamado, nenhuma rede externa é tocada. Servidor só em 127.0.0.1:6970.</p>
  </section>
</main>
<script>
document.getElementById('delegar').addEventListener('click', async () => {
  const saida = document.getElementById('saida');
  let carga = {};
  try { carga = JSON.parse(document.getElementById('carga').value || '{}'); }
  catch { saida.textContent = 'carga não é JSON válido'; return; }
  const r = await fetch('/api/delegar', {method:'POST', headers:{'content-type':'application/json'},
    body: JSON.stringify({de:Number(document.getElementById('de').value),
      capacidade:document.getElementById('cap').value, carga})});
  saida.textContent = JSON.stringify(await r.json(), null, 2);
});
</script>
</body></html>`;
}
