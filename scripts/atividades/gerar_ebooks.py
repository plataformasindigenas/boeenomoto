#!/usr/bin/env python3
"""Monta os e-books (PDF A4) das pastas "Crianças de 5 e 6 anos" e "Crianças de 7 a 8 anos".

Cada e-book junta as folhas A4 que as próprias atividades imprimem (botões "Imprimir"), com capa,
sumário e, no de 7 a 8 anos, as respostas no fim. O campo Data fica em branco. Os exercícios que
sorteiam palavras usam uma semente fixa, então o PDF sai igual a cada vez que o script roda.

Saídas:
  static/atividades/5-6-anos/caderno-bororo-5-6-anos.pdf
  static/atividades/7-8-anos/caderno-bororo-7-8-anos.pdf

Situação (17/12/2026): os PDFs ainda NÃO vão para o site (pedido da Josiane). Rode o script só
quando for decidido publicar, e acrescente então os botões de baixar nas pastas.

Uso:  python3 scripts/atividades/gerar_ebooks.py [--chrome /caminho/do/chrome]
Precisa de: playwright (pip install playwright) e um Chrome ou Chromium.
"""
import asyncio, functools, http.server, os, sys, threading

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STATIC = os.path.join(RAIZ, "static")
PORTA = 8799
BASE = f"http://localhost:{PORTA}/atividades/"

SEMENTE = """(() => { let a = 20261217; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.print = () => {}; })();"""

# (título no sumário, página, ações antes de imprimir, botão, pegar gabarito)
LIVROS = {
    "5-6-anos": {
        "titulo": "Caderno de atividades Bororo", "sub": "Crianças de 5 e 6 anos",
        "capa_img": "caderno/contornos/apodo.png",
        "partes": [
            ("Linhas para cobrir", "5-6-anos/linhas/", [], "#imprimir", False),
            ("Pinte e escreva", "5-6-anos/colorir/", [], "#impTudo", False),
            ("Desenhe e escreva", "5-6-anos/desenhe-escreva/", [], "#imprimir", False),
            ("Alfabeto para cobrir e pintar", "5-6-anos/alfabeto/", [], "#impTudo", False),
            ("Números para cobrir e contar", "5-6-anos/numeros/", [], "#impTudo", False),
            ("Formas para cobrir e desenhar", "5-6-anos/formas/", [], "#impTudo", False),
            ("Imi · Eu sou assim", "5-6-anos/eu-sou/", [], "#impBranco", False),
        ],
    },
    "7-8-anos": {
        "titulo": "Caderno de atividades Bororo", "sub": "Crianças de 7 a 8 anos",
        "capa_img": "caderno/contornos/kawaru.png",
        "partes": [(t, "7-8-anos/caderno/", [f"#abas button[data-id={i}]"] + extra, "#imprimir", i != "desenhe")
                   for t, i, extra in [
                       ("Escreva o nome em Bororo", "escreva", []), ("Marque a palavra certa", "marque", []),
                       ("Circule o significado", "circule", []), ("Ligue as palavras", "ligue", []),
                       ("Enumere", "enumere", []), ("Complete com as vogais", "complete", []),
                       ("Complete com as consoantes", "consoantes", []), ("Complete o pedaço que falta", "silaba", []),
                       ("Conte as letras", "conte", []), ("Escreva em Bororo", "bororo", []),
                       ("Para desenhar", "desenhe", []),
                       ("Caça-palavras · Animais", "caca", ['[data-tema="0"]']),
                       ("Caça-palavras · Plantas e alimentos", "caca", ['[data-tema="1"]']),
                       ("Caça-palavras · Objetos", "caca", ['[data-tema="2"]']),
                       ("Folha de revisão: todos os nomes", "todos", []),
                   ]] + [("Caderno de palavras", "7-8-anos/palavras/", [], "#imprimir", False)],
    },
}

CSS_LIVRO = """
@page { size: A4; margin: 14mm; }
body { margin: 0; background: #fff; }
.ficha .folha { position: relative; height: 266mm; overflow: hidden; box-sizing: border-box; }
.ficha .folha .pag { position: absolute; bottom: 0; right: 0; font: 700 10pt sans-serif; color: #888; }
.capa { display: flex; flex-direction: column; justify-content: space-between; text-align: center; }
.capa .t1 { font: 800 34pt Georgia, serif; color: var(--urucum); margin: 18mm 0 4mm; }
.capa .t2 { font: 700 20pt sans-serif; color: var(--texto); margin: 0; }
.capa img { width: 120mm; height: 95mm; object-fit: contain; margin: 0 auto; display: block; }
.capa .letras { font: 800 17pt Georgia, serif; letter-spacing: .28em; color: var(--texto); }
.capa .letras b { color: var(--urucum); }
.capa .pe { font-size: 10pt; color: #555; line-height: 1.5; }
.capa .eu { text-align: left; margin: 0 20mm; font-size: 13pt; }
.capa .eu div { border-bottom: 1.5px solid #999; height: 10mm; margin-bottom: 3mm; }
.sumario h1 { margin-bottom: 6mm !important; }
.sumario p { display: flex; gap: 2mm; font-size: 13pt; margin: 0 0 3.2mm; }
.sumario p span.pts { flex: 1; border-bottom: 1.5px dotted #aaa; margin-bottom: 1.2mm; }
.sumario .sec { font-weight: 800; color: var(--urucum); margin-top: 6mm; }
.divisor { display: flex; flex-direction: column; justify-content: center; text-align: center; }
.divisor h1 { font-size: 30pt !important; }
"""


def servidor():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=STATIC)
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(("localhost", PORTA), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


async def folhas_da_parte(pg, url, acoes, botao, com_gab):
    await pg.goto(BASE + url)
    await pg.wait_for_timeout(700)
    if com_gab:
        await pg.check("#gab")
    for a in acoes:
        await pg.click(a)
        await pg.wait_for_timeout(250)
    await pg.click(botao)
    await pg.wait_for_timeout(500)
    # caminhos absolutos para as imagens; estilos próprios da página (impressão) vão junto
    return await pg.evaluate("""() => ({ folhas: [...document.querySelectorAll('#ficha .folha')].map(f => {
        f.querySelectorAll('img').forEach(i => i.setAttribute('src', i.src)); return f.outerHTML; }),
        estilos: [...document.querySelectorAll('head style')].map(s => s.textContent) })""")


async def gerar(chrome):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=chrome) if chrome else await p.chromium.launch()
        for pasta, L in LIVROS.items():
            ctx = await br.new_context(viewport={"width": 1100, "height": 900})
            await ctx.add_init_script(SEMENTE)
            pg = await ctx.new_page()
            corpo, respostas, sumario, estilos = [], [], [], []
            for titulo, url, acoes, botao, com_gab in L["partes"]:
                r = await folhas_da_parte(pg, url, acoes, botao, com_gab)
                fs = r["folhas"]
                estilos += [e for e in r["estilos"] if e not in estilos]
                if com_gab:
                    fs, gab = fs[:-1], fs[-1:]
                    respostas.append((titulo, gab))
                sumario.append((titulo, len(corpo) + 3))  # capa = 1, sumário = 2
                corpo += fs
            pag_resp = len(corpo) + 3
            resp_folhas = []
            if respostas:
                resp_folhas.append(f'<section class="folha divisor"><h1>Respostas</h1><p>Para a professora, o professor ou a família conferir.</p></section>')
                for t, g in respostas:
                    resp_folhas += g
            letras = "".join(f"<b>{l}</b>" if l in "aeiou" else l for l in "abcdegijkmnoprtuw")
            capa = f"""<section class="folha capa"><div><div class="faixa"></div><p class="t1">{L['titulo']}</p>
              <p class="t2">{L['sub']}</p></div><img src="{BASE + L['capa_img']}" alt="">
              <p class="letras">{letras}</p>
              <div class="eu"><p style="margin:0 0 1mm">Este caderno é de:</p><div></div><p style="margin:0 0 1mm">Escola:</p><div></div></div>
              <p class="pe">Plataforma Boe Eno Moto · boeenomoto.terradoc.org/atividades<br>Uso educativo, distribuição gratuita.
              Palavras do Dicionário Boe Eno Moto; grafias a conferir com professoras e professores Boe.</p><div class="faixa"></div></section>"""
            linhas = "".join(f'<p><span>{t}</span><span class="pts"></span><span>{n}</span></p>' for t, n in sumario)
            if respostas:
                linhas += f'<p class="sec"><span>Respostas</span><span class="pts"></span><span>{pag_resp}</span></p>'
            sumario_html = f'<section class="folha sumario"><h1>Sumário</h1><div class="faixa"></div>{linhas}</section>'
            todas = [capa, sumario_html] + corpo + resp_folhas
            todas = [f.replace("</section>", f'<span class="pag">{i + 1}</span></section>', 1) if i else f
                     for i, f in enumerate(todas)]
            html = f"""<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>{L['titulo']} · {L['sub']}</title>
              <link rel="stylesheet" href="{BASE}vogais-consoantes/atividades.css"><link rel="stylesheet" href="{BASE}caderno/caderno.css?v=3">
              <style>{''.join(estilos)}</style><style>{CSS_LIVRO}</style></head><body><div id="ficha" class="ficha">{''.join(todas)}</div></body></html>"""
            # a página precisa estar no mesmo servidor para carregar as imagens
            caminho_tmp = os.path.join(STATIC, "atividades", pasta, "_livro_tmp.html")
            with open(caminho_tmp, "w", encoding="utf-8") as f:
                f.write(html)
            try:
                await pg.goto(BASE + pasta + "/_livro_tmp.html")
                await pg.wait_for_load_state("networkidle")
                await pg.emulate_media(media="print")
                destino = os.path.join(STATIC, "atividades", pasta, f"caderno-bororo-{pasta}.pdf")
                await pg.pdf(path=destino, format="A4", print_background=True, prefer_css_page_size=True)
            finally:
                os.remove(caminho_tmp)
            print(pasta, len(todas), "folhas →", os.path.relpath(destino, RAIZ))
            await ctx.close()
        await br.close()


if __name__ == "__main__":
    chrome = sys.argv[sys.argv.index("--chrome") + 1] if "--chrome" in sys.argv else None
    s = servidor()
    try:
        asyncio.run(gerar(chrome))
    finally:
        s.shutdown()
