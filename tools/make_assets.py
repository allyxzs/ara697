#!/usr/bin/env python3
"""Gera assets/logo.svg, assets/print.png e assets/demo.gif do ARA 697
(mesa redonda com telefones de lata e barbante) só com PIL."""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AGENTES = [(600, "Orquestrador"), (604, "Webhooks Hub"), (622, "Fila de Tarefas"),
           (629, "Central"), (697, "Ponte"), (698, "Barramento"), (699, "Suprema")]
LIGACOES = [(0, 1), (0, 2), (4, 5), (1, 3), (2, 4), (6, 4)]
MADEIRA, MADEIRA_ESC, CREME, TERRA, AZUL, BARBANTE = (
    (169, 116, 63), (74, 47, 23), (244, 234, 216), (181, 83, 60),
    (49, 85, 110), (138, 109, 59))


def fonte(tamanho, negrito=False):
    caminhos = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if negrito
                else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"]
    for caminho in caminhos:
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def posicoes(cx, cy, raio):
    return [(cx + raio * math.cos(i / len(AGENTES) * 2 * math.pi - math.pi / 2),
             cy + raio * math.sin(i / len(AGENTES) * 2 * math.pi - math.pi / 2))
            for i in range(len(AGENTES))]


def lata(d, x, y, numero, nome, ativa=False):
    d.ellipse([x - 36, y + 26, x + 36, y + 42], fill=(0, 0, 0, 60))
    d.rounded_rectangle([x - 32, y - 28, x + 32, y + 30], 7,
                        fill=(200, 204, 208), outline=(125, 131, 138), width=3)
    d.ellipse([x - 32, y - 36, x + 32, y - 20], fill=(232, 235, 238),
              outline=(125, 131, 138), width=3)
    d.rectangle([x - 32, y - 6, x + 32, y + 12], fill=TERRA if ativa else AZUL)
    d.text((x, y + 3), str(numero), font=fonte(17, True), fill=CREME, anchor="mm")
    d.text((x, y + 48), nome, font=fonte(14, True), fill=(59, 47, 35), anchor="mm")


def cena(pulso=None, largura=1100, altura=760):
    img = Image.new("RGB", (largura, altura), (46, 36, 26))
    d = ImageDraw.Draw(img, "RGBA")
    d.text((36, 26), "ARA 697 · Ponte de Agentes", font=fonte(34, True), fill=CREME)
    d.text((36, 70), "telefones de lata e barbante: delegação entre agentes ARA",
           font=fonte(19), fill=(216, 198, 165))
    cx, cy = largura // 2, altura // 2 + 42
    d.ellipse([cx - 430, cy - 300, cx + 430, cy + 300], fill=MADEIRA,
              outline=MADEIRA_ESC, width=14)
    for r in (340, 250, 160):
        d.ellipse([cx - r, cy - r * 0.7, cx + r, cy + r * 0.7],
                  outline=(140, 94, 50), width=3)
    pos = posicoes(cx, cy, 315)
    pos = [(x, cy + (y - cy) * 0.72) for x, y in pos]
    for i, (a, b) in enumerate(LIGACOES):
        xa, ya = pos[a]; xb, yb = pos[b]
        mx, my = (xa + xb) / 2, (ya + yb) / 2 + 34
        pontos = []
        for t in range(41):
            u = t / 40
            pontos.append(((1-u)**2*xa + 2*(1-u)*u*mx + u*u*xb,
                           (1-u)**2*ya + 2*(1-u)*u*my + u*u*yb))
        for j in range(0, 40, 2):
            d.line([pontos[j], pontos[j + 1]], fill=BARBANTE, width=3)
        if pulso is not None and i == pulso % len(LIGACOES):
            u = (pulso % 10) / 9
            px = (1-u)**2*xa + 2*(1-u)*u*mx + u*u*xb
            py = (1-u)**2*ya + 2*(1-u)*u*my + u*u*yb
            d.ellipse([px - 13, py - 13, px + 13, py + 13], fill=TERRA,
                      outline=CREME, width=3)
    d.text((cx, cy - 14), "mesa redonda", font=fonte(24, True), fill=CREME, anchor="mm")
    d.text((cx, cy + 16), "11 mensagens na demo", font=fonte(16), fill=(232, 213, 174), anchor="mm")
    for i, ((numero, nome), (x, y)) in enumerate(zip(AGENTES, pos)):
        lata(d, x, y, numero, nome, ativa=(numero == 697))
    return img


def main():
    assets = os.path.join(RAIZ, "assets")
    os.makedirs(assets, exist_ok=True)
    cena().save(os.path.join(assets, "print.png"))
    quadros = [cena(pulso=i) for i in range(60)]
    quadros[0].save(os.path.join(assets, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=250, loop=0)
    pos = posicoes(120, 120, 78)
    barbantes = "".join(
        f'<path d="M{pos[a][0]:.0f} {pos[a][1]:.0f} L{pos[b][0]:.0f} {pos[b][1]:.0f}" '
        f'stroke="#8a6d3b" stroke-width="2" stroke-dasharray="4 3"/>' for a, b in LIGACOES)
    latas = "".join(
        f'<g><rect x="{x-17:.0f}" y="{y-15:.0f}" width="34" height="30" rx="4" '
        f'fill="#c8ccd0" stroke="#7d838a" stroke-width="2"/>'
        f'<rect x="{x-17:.0f}" y="{y-3:.0f}" width="34" height="10" '
        f'fill="{"#b5533c" if n == 697 else "#31556e"}"/>'
        f'<text x="{x:.0f}" y="{y+4:.0f}" text-anchor="middle" font-family="monospace" '
        f'font-size="9" font-weight="bold" fill="#fff7ea">{n}</text></g>'
        for (n, _), (x, y) in zip(AGENTES, pos))
    logo = (f'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '
            f'viewBox="0 0 240 240"><circle cx="120" cy="120" r="112" fill="#a9743f" '
            f'stroke="#4a2f17" stroke-width="8"/>{barbantes}{latas}</svg>\n')
    with open(os.path.join(assets, "logo.svg"), "w", encoding="utf-8") as f:
        f.write(logo)
    print("assets do ara697 gerados: logo.svg, print.png, demo.gif")


if __name__ == "__main__":
    main()
