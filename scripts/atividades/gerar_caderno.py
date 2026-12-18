#!/usr/bin/env python3
"""Gera os dados e os desenhos de contorno do "Caderno de atividades" Bororo.

Modelo de atividades: caderno de palavras da língua Terena (professora Tati). Do caderno Terena veio
só o formato das atividades (escreva o nome, marque a correta, ligue, circule, enumere, complete as
letras, conte as letras, para desenhar, para colorir, linhas básicas, alfabeto para cobrir, ficha
"eu sou"). Palavras, desenhos e letras são só do Boe Eno Moto (regra: não misturar os povos).

Saídas:
  static/atividades/caderno/caderno-dados.js   (palavras com desenho, alfabeto para cobrir, glossário)
  static/atividades/caderno/contornos/*.png    (desenhos para pintar, tirados das aquarelas e dos objetos)

Cada palavra do glossário é conferida em data/dictionary.tsv (primeira palavra da entrada + uma
palavra-chave do significado). Quem não passa fica de fora e aparece no relatório.
As partes do corpo também seguem o dicionário (mesmas palavras do caça-palavras e de Partes do corpo).

Uso:  python3 scripts/atividades/gerar_caderno.py [--sem-contornos]
Precisa de: opencv-python, numpy, rsvg-convert (só para os contornos).
"""
import csv, json, os, re, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ATIV = os.path.join(RAIZ, "static", "atividades")
SAIDA = os.path.join(ATIV, "caderno")

# ---------------------------------------------------------------- palavras com desenho
# caminho da imagem colorida a partir de static/atividades/
AQUARELAS = [  # 7-8-anos/imagens (aquarelas da plataforma)
    ("jugorewu", "porco", "animais"), ("raru", "folha", "natureza"), ("ke", "morcego", "animais"),
    ("bako", "banana", "plantas"), ("kiwarewu", "rato", "animais"), ("buke", "tamanduá-bandeira", "animais"),
    ("bace", "garça", "animais"), ("kidorewu", "sanhaço", "animais"), ("apodo", "tucano", "animais"),
    ("uwai", "jacaré", "animais"), ("kawaru", "cavalo", "animais"), ("arigao", "cachorro", "animais"),
    ("pari", "ema", "animais"), ("kuiada", "milho", "plantas"), ("baipororogu", "janela", "objetos"),
    ("kudae", "roupa", "objetos"),
]
OBJETOS = [  # vogais-consoantes/img/objetos (desenhos provisórios; beto e buke/rede ficam de fora)
    ("baiga", "arco"), ("tugo", "flecha"), ("kodorabo", "cesto redondo"), ("aria", "panela de barro"),
    ("pori", "pote"), ("kaibori", "mão de pilão"), ("micira", "peneira"), ("baku", "abano, bandeja"),
    ("kuiara", "espátula de mexer comida"), ("puduga", "pente"),
]

# ---------------------------------------------------------------- alfabeto para cobrir (5 e 6 anos)
# letra -> palavra; "desenho" = tem contorno; sem desenho a criança desenha no quadro
ALFABETO = [
    ("a", "apodo"), ("b", "bako"), ("c", "bace"), ("d", "kuiada"), ("e", "ke"), ("g", "baipororogu"),
    ("i", "i"), ("j", "jugorewu"), ("k", "kawaru"), ("m", "micira"), ("n", "nabure"), ("o", "pori"),
    ("p", "pari"), ("r", "raru"), ("t", "tugo"), ("u", "uwai"), ("w", "kiwarewu"),
]
SEM_DESENHO = {"i": "árvore", "nabure": "arara-vermelha"}

# ---------------------------------------------------------------- números de 1 a 5 (5 e 6 anos)
# Só os números que estão no Dicionário com o sentido em português (data/dictionary.tsv, classe NUM):
# pobe (dois), pobe ma jewu metuia bokware (três), puibiji (quatro). "mito" está no Dicionário sem
# tradução e "cinco" não está: os dois ficam em português até professoras e professores Boe conferirem.
# (número, palavra ou "", nome em português, desenho para contar: um objeto só por desenho)
NUMEROS = [(1, "", "um", "apodo"), (2, "pobe", "dois", "bako"), (3, "pobe ma jewu metuia bokware", "três", "kawaru"),
           (4, "puibiji", "quatro", "pari"), (5, "", "cinco", "kuiada")]

# ---------------------------------------------------------------- glossário (palavra, pt, chave no dicionário)
GLOSSARIO = [
    ("Animais", [
        ("adugo", "onça-pintada", "onça"), ("ki", "anta", "anta"), ("jui", "caititu", "caititu"),
        ("jugo", "queixada", "queixada"), ("akiwa", "capivara", "capivara"), ("kudobo", "quati", "quati"),
        ("buke", "tamanduá-bandeira", "tamanduá"), ("enokuri", "tatu-bola", "tatu"), ("uwai", "jacaré", "jacaré"),
        ("pari", "ema", "ema"), ("mea", "cutia", "cutia"), ("nabure", "arara-vermelha", "arara"),
        ("okwa", "lobinho", "lobinho"), ("rie", "lobo-guará", "lobo"), ("irui", "sinimbu", "sinimbu"),
        ("ciwaje", "urubu-caçador", "urubu"), ("apu", "paca", "paca"), ("kodokodo", "caxinguelê", "caxinguelê"),
        ("jugorewu", "porco", "porco"), ("ke", "morcego", "morcego"), ("kiwarewu", "rato", "rato"),
        ("bace", "garça", "garça"), ("kidorewu", "sanhaço", "sanhaço"), ("apodo", "tucano", "tucano"),
        ("kawaru", "cavalo", "cavalo"), ("arigao", "cachorro", "cachorro"),
    ]),
    ("Objetos", [
        ("baiga", "arco", "arco"), ("tugo", "flecha", "flecha"), ("kodorabo", "cesto redondo", "cesto"),
        ("aria", "panela", "panela"), ("pori", "pote", "pote"), ("kaibori", "mão de pilão", "pilão"),
        ("micira", "peneira", "peneira"), ("baku", "abano, bandeja", "bandeja"),
        ("kuiara", "espátula de mexer comida", "espátula"), ("puduga", "pente", "pente"),
        ("bapera", "papel, livro, caderno", "papel"), ("kudae", "roupa", "roupa"),
        ("baipororogu", "janela", "janela"),
    ]),
    ("Natureza", [
        ("meri", "sol", "sol"), ("bubutu", "chuva", "chuva"), ("bakuru", "vento", "vento"),
        ("pobo", "água, rio", "água"), ("itura", "mata", "mata"), ("moto", "terra, chão", "terra"),
        ("raru", "folha", "folha"), ("i", "árvore", "árvore"),
    ]),
    ("Plantas e alimentos", [
        ("kuiada", "milho", "milho"), ("bako", "banana", "banana"), ("tugogo", "buritirana", "buritirana"),
        ("nonogo", "urucum", "urucu"), ("bie", "jenipapo", "jenipapo"), ("bato", "mangaba", "mangaba"),
        ("eka", "mutamba", "mutamba"), ("boko", "marmelada-preta", "marmelada"), ("pora", "aguapé", "aguapé"),
    ]),
    ("Lugares", [
        ("boepa", "roça", "roça"), ("wororo", "pátio, aldeia", "pátio"), ("ba", "aldeia", "aldeia"),
    ]),
    ("Pessoas e família", [
        ("imi", "eu", "eu"), ("muga", "mãe", "mãe"), ("ogwa", "pai", "pai"), ("wobe", "família, povo", "família"),
        ("imedu", "homem", "homem"),
        ("aredu", "mulher", "mulher"), ("iparedu", "menino, rapaz", "menino"), ("nogwaredu", "menina", "menina"),
        ("ore", "filho", "filho"), ("ogwa pega", "avô", "avô"), ("muga pega", "avó", "avó"),
        ("metuia", "amigo, colega", "amigo"),
    ]),
    ("Fazer", [
        ("roredu", "brincar", "brincar"), ("ragodu", "cantar", "cantar"), ("wogu", "pescar", "pescar"),
        ("okwage", "comer, comida", "comer"), ("aiwo", "olhar, ver", "olhar"), ("arego", "correr", "correr"),
        ("togwagigido", "rir, sorrir", "rir"), ("aimo", "tomar banho", "banhar"), ("mearudu", "ouvir, pensar", "ouvir"),
    ]),
    ("Cores", [
        ("kigadurewu", "branco", "branco"), ("corewu", "preto", "preto"), ("kujagurewu", "vermelho", "vermelho"),
        ("ekurewu", "amarelo", "amarelo"), ("kaworurewu", "azul, verde", "azul"), ("kagorirewu", "roxo", "roxo"),
        ("atugorewu", "pintado, malhado", "malhado"),
    ]),
    ("Céu e tempo", [
        ("baru", "céu", "céu"), ("ari", "lua", "lua"), ("boe tugu", "nuvem", "nuvem"), ("boiaruru", "trovão", "trovão"),
        ("jeragudu", "relâmpago", "relâmpago"), ("uru", "calor", "calor"), ("biaku", "frio", "frio"),
        ("meriji", "dia, de dia", "dia"), ("boe co", "noite", "noite"), ("awu meri ji", "hoje", "hoje"),
        ("jawu ji", "ontem", "ontem"), ("barogwato", "amanhã", "amanhã"),
    ]),
    ("Casa e comida", [
        ("bai", "casa", "casa"), ("joru", "fogo", "fogo"), ("jeredudu", "fumaça", "fumaça"), ("jorugudu", "cinza", "cinza"),
        ("kodu", "carne", "carne"), ("jukudu", "farinha de mandioca", "farinha"), ("ta kudu", "sal", "sal"),
    ]),
    ("O que eu sinto", [
        ("jekare", "alegria", "alegria"), ("maekodugodu", "tristeza", "tristeza"), ("pagudu", "medo", "medo"),
        ("boekori", "raiva", "raiva"), ("kuroro", "fome, sede", "fome"), ("nudu", "sono", "sono"),
    ]),
    ("Como é?", [
        ("kurirewu", "grande", "grande"), ("pirogo", "pequeno", "pequeno"), ("aidugiri", "bonito, bom", "bonito"),
        ("ururewu", "quente", "quente"),
    ]),
    ("Outras palavras", [
        ("bataru", "palavra, língua", "palavra"), ("ema", "sim", "sim"), ("kuruga", "lagoa", "lagoa"),
        ("kugaru", "areia", "areia"), ("ri", "pedra, morro", "pedra"),
    ]),
]
# palavras opostas (7 a 8 anos): (palavra, pt, chave no dicionário, emoji)
OPOSTOS = [
    (("kurirewu", "grande", "grande", "🐘"), ("pirogo", "pequeno", "pequeno", "🐜")),
    (("ururewu", "quente", "quente", "🔥"), ("biaku", "frio", "frio", "🧊")),
    (("meriji", "de dia", "dia", "☀️"), ("boe co", "noite", "noite", "🌙")),
    (("kigadurewu", "branco", "branco", "⚪"), ("corewu", "preto", "preto", "⚫")),
    (("jawu ji", "ontem", "ontem", "⬅️"), ("barogwato", "amanhã", "amanhã", "➡️")),
    (("jekare", "alegria", "alegria", "😄"), ("maekodugodu", "tristeza", "tristeza", "😢")),
    (("amarewu", "bom", "bom", "👍"), ("beragadurewu", "ruim", "ruim", "👎")),
    (("imedu", "homem", "homem", "👨"), ("aredu", "mulher", "mulher", "👩")),
    (("iparedu", "menino", "menino", "👦"), ("nogwaredu", "menina", "menina", "👧")),
    (("ogwa", "pai", "pai", "👨‍👧"), ("muga", "mãe", "mãe", "👩‍👧")),
    (("ogwa pega", "avô", "avô", "👴"), ("muga pega", "avó", "avó", "👵")),
]
# sinônimos (9 e 10 anos): pares com o mesmo sentido no dicionário; diferenças de uso a pesquisar
SINONIMOS = [
    ("perna, coxa", ("pogora", "perna"), ("bopona", "perna")),
    ("ombro", ("kanao", "ombro"), ("itowuia", "ombro")),
    ("pescoço", ("itoru", "pescoço"), ("koboa", "pescoço")),
    ("fogo", ("joru", "fogo"), ("ru", "fogo")),
    ("medo", ("pagudu", "medo"), ("jokugudu", "medo")),
    ("grande", ("kurirewu", "grande"), ("korigiri", "grande")),
    ("pequeno", ("pirogo", "pequeno"), ("biegarewu", "pequeno")),
    ("fraco", ("kuruporewu", "fraco"), ("rakagirikarewu", "fraco")),
]

# fotos da Fauna (data/fauna.yaml) para os opostos: (id grande, id pequeno) e (id branco, id preto)
# só bichos com nome Bororo e sentido em português no dicionário: (id, palavra, pt, chave)
FAUNA_GRANDE_PEQUENO = [((10, "ki", "anta", "anta"), (26, "kodokodo", "caxinguelê", "caxinguelê")),
                        ((12, "buke", "tamanduá-bandeira", "tamanduá"), (24, "apogo", "tamanduá-mirim", "tamanduá mirim")),
                        ((92, "pari", "ema", "ema"), (91, "parikiogodo", "perdiz", "perdiz")),
                        ((29, "akiwa", "capivara", "capivara"), (39, "kurugo", "preá", "preá")),
                        ((1, "adugo", "onça-pintada", "onça"), (3, "aimearewu", "gato-mourisco", "gato mourisco"))]
FAUNA_BRANCO_PRETO = [((63, "bace", "garça", "garça"), (50, "kugu corewu", "coruja preta", "coruja preta"))]
# bichos com duas formas do nome no dicionário (para pesquisar com os mais velhos, 9 e 10 anos)
FAUNA_DOIS_NOMES = [(29, "akiwa", "okiwa"), (56, "kudoro", "kudora"), (70, "kadagare", "kadogare")]

CORPO = [  # forma do Dicionário (revisão de 16/12/2026; antes: formas com i- dos textos de Coqueiro)
    ("aora", "cabeça", "cabeça"), ("jeri", "testa", "testa"), ("joku", "olho", "olho"), ("eno", "nariz", "nariz"),
    ("kanao", "ombro", "ombro"), ("kana", "braço", "braço"), ("iera", "mão", "mão"), ("kubaru", "barriga", "barriga"),
    ("pogora", "perna", "perna"), ("bure", "pé", "pé"), ("bia", "orelha", "orelha"), ("okwa", "boca, lábio", "boca"),
    ("eru", "língua", "língua"), ("itoru", "pescoço", "pescoço"), ("ao", "cabelo", "cabelo"), ("inogi", "unha", "unha"),
    ("pogodao", "joelho", "joelho"), ("bapo", "coração", "coração"),
]


def dicionario():
    d = {}
    with open(os.path.join(RAIZ, "data", "dictionary.tsv"), encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            entrada = r["entry"].strip()
            cabeca = entrada.split(" ")[0]
            inteira = re.sub(r"\s*\(.*$", "", entrada)  # entrada sem o que vem entre parênteses
            for k in {cabeca, inteira}:
                d.setdefault(k, []).append(r["definition"].lower())
    return d


def audios(D_ids):
    """Escolhe uma gravação do dicionário para cada palavra, pelo manifest (entrada certa, sentido certo).
    Prefere o arquivo sem sufixo de falante. Devolve {palavra: nome do arquivo em data/audio}."""
    rows = {}
    with open(os.path.join(RAIZ, "data", "dictionary.tsv"), encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            rows[r["id"]] = r
    man = []
    with open(os.path.join(RAIZ, "data", "audio", "manifest.tsv"), encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            if r.get("consent", "").strip() == "approved" and r["entry_id"] in rows:
                man.append(r)
    escolha = {}
    for palavra, chave in D_ids:
        cands = []
        for m in man:
            e = rows[m["entry_id"]]
            if re.sub(r"\s*\(.*$", "", e["entry"].strip()) == palavra and chave in e["definition"].lower():
                cands.append(m["file"])
        if cands:
            escolha[palavra] = sorted(cands, key=lambda a: ("__" in a, a))[0]
    return escolha


def contorno(src, dst, objeto=False, tam=900):
    import cv2, numpy as np
    im = cv2.imread(src)
    h, w = im.shape[:2]
    s = tam / max(h, w)
    im = cv2.resize(im, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    d = cv2.divide(g, cv2.GaussianBlur(g, (0, 0), 9), scale=255)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)
    if objeto:
        bordas = cv2.Canny(cv2.GaussianBlur(lab, (0, 0), 1.5), 25, 60)
        linha = (d < 185).astype(np.uint8) * 255
    else:
        bordas = cv2.Canny(cv2.GaussianBlur(lab, (0, 0), 2.2), 30, 70)
        linha = (d < 205).astype(np.uint8) * 255
    linha = cv2.bitwise_or(linha, bordas)
    n, rot, est, _ = cv2.connectedComponentsWithStats(linha, 8)
    manter = np.isin(rot, [i for i in range(1, n) if est[i, 4] >= 40])
    traco = cv2.dilate((manter * 255).astype(np.uint8), np.ones((3, 3) if objeto else (2, 2), np.uint8))
    ys, xs = np.where(traco > 0)
    m = 30
    traco = traco[max(0, ys.min() - m):ys.max() + m, max(0, xs.min() - m):xs.max() + m]
    out = cv2.GaussianBlur(255 - traco, (0, 0), 0.7)
    out = (out // 32 * 32 + (out >= 224) * 31).astype(np.uint8)  # poucos tons de cinza: arquivo menor
    cv2.imwrite(dst, out, [cv2.IMWRITE_PNG_COMPRESSION, 9])


def main():
    D = dicionario()
    faltas = []
    desenhos = []
    for p, pt, grupo in AQUARELAS:
        desenhos.append({"palavra": p, "pt": pt, "grupo": grupo, "cor": f"7-8-anos/imagens/{p}.jpg",
                         "contorno": f"caderno/contornos/{p}.png"})
    for p, pt in OBJETOS:
        desenhos.append({"palavra": p, "pt": pt, "grupo": "objetos", "cor": f"vogais-consoantes/img/objetos/{p}.svg",
                         "contorno": f"caderno/contornos/{p}.png"})
    for x in desenhos:
        if x["palavra"] not in D:
            faltas.append(("desenho", x["palavra"]))

    por_palavra = {x["palavra"]: x for x in desenhos}
    alfabeto = []
    for letra, p in ALFABETO:
        x = por_palavra.get(p)
        alfabeto.append({"letra": letra, "palavra": p, "pt": x["pt"] if x else SEM_DESENHO[p],
                         "contorno": x["contorno"] if x else ""})

    numeros = []
    for n, p, pt, desenho in NUMEROS:
        if p and pt not in D.get(p, []):
            raise SystemExit(f"número {n}: {p} não é {pt} no dicionário")
        x = por_palavra[desenho]
        numeros.append({"n": n, "palavra": p or pt, "pt": pt, "emPortugues": not p, "desenho": x["palavra"],
                        "desenhoPt": x["pt"].split(",")[0], "contorno": x["contorno"]})

    glossario = []
    for nome, itens in GLOSSARIO:
        ok = []
        for p, pt, chave in itens:
            defs = D.get(p, [])
            if any(chave.lower() in d for d in defs):
                ok.append({"palavra": p, "pt": pt})
            else:
                faltas.append((nome, p))
        glossario.append({"grupo": nome, "palavras": ok})
    GLOSSARIO_CORPO = [("Corpo", CORPO)]
    for nome, itens in GLOSSARIO_CORPO:
        ok = []
        for p, pt, chave in itens:
            if any(chave in d for d in D.get(p, [])):
                ok.append({"palavra": p, "pt": pt})
            else:
                faltas.append((nome, p))
        glossario.append({"grupo": nome, "palavras": ok})

    # opostos e sinônimos: os dois lados precisam conferir no dicionário
    opostos, sinonimos = [], []
    for a, b in OPOSTOS:
        if all(any(x[2] in d for d in D.get(x[0], [])) for x in (a, b)):
            opostos.append([{"palavra": x[0], "pt": x[1], "emoji": x[3]} for x in (a, b)])
        else:
            faltas.append(("opostos", a[0] + "/" + b[0]))
    for sentido, a, b in SINONIMOS:
        if all(any(x[1] in d for d in D.get(x[0], [])) for x in (a, b)):
            defs = {x[0]: next(d for d in D[x[0]] if x[1] in d) for x in (a, b)}
            sinonimos.append({"sentido": sentido, "palavras": [{"palavra": x[0], "pt": defs[x[0]]} for x in (a, b)]})
        else:
            faltas.append(("sinônimos", a[0] + "/" + b[0]))

    # fauna: fotos com crédito
    import yaml
    fauna = {x["id"]: x for x in yaml.safe_load(open(os.path.join(RAIZ, "data", "fauna.yaml"), encoding="utf-8"))}
    def foto(i, palavra=None, pt=None, chave=None):
        x = fauna[i]
        img = [a for a in os.listdir(os.path.join(RAIZ, "static", "images")) if a.startswith("fauna_%03d_" % i)]
        assert img and x.get("pic_credit"), i
        if palavra:  # nome Bororo precisa estar no dicionário com o sentido em português
            assert any(chave in d for d in D.get(palavra, [])), (palavra, chave)
        return {"palavra": palavra, "pt": pt or x["name_portuguese"].split(" / ")[0].split(" (")[0],
                "img": "../images/" + img[0], "credito": x["pic_credit"]}
    fauna_opostos = {"grande_pequeno": [[foto(*a), foto(*b)] for a, b in FAUNA_GRANDE_PEQUENO],
                     "branco_preto": [[foto(*a), foto(*b)] for a, b in FAUNA_BRANCO_PRETO]}
    entradas = []
    with open(os.path.join(RAIZ, "data", "dictionary.tsv"), encoding="utf-8") as f:
        entradas = [(r["entry"].lower(), r["definition"]) for r in csv.DictReader(f, delimiter="\t")]
    fauna_dois = []
    for i, a, b in FAUNA_DOIS_NOMES:
        prova = [e + " = " + d for e, d in entradas if re.search(r"\b%s\b" % a, e) and re.search(r"\b%s\b" % b, e + " " + d)]
        if prova:
            fauna_dois.append({**foto(i), "palavra": a, "nomes": [a, b], "dicionario": prova[0][:120]})
        else:
            faltas.append(("dois nomes", a + "/" + b))

    # áudios do dicionário (só gravações aprovadas, do sentido certo)
    pedidos = [(x["palavra"], x["pt"].split(",")[0].split(" ")[0].lower()) for x in desenhos]
    for g in GLOSSARIO + [("Corpo", CORPO)]:
        pedidos += [(p, chave) for p, pt, chave in g[1]]
    pedidos += [(x[0], x[2]) for par in OPOSTOS for x in par]
    pedidos += [x for _, a, b in SINONIMOS for x in (a, b)]
    pedidos += [("i", "árvore")] + [(p, pt) for _, p, pt, _ in NUMEROS if p]
    som = audios(pedidos)
    os.makedirs(os.path.join(SAIDA, "audio"), exist_ok=True)
    import shutil
    for palavra, arq in som.items():
        shutil.copyfile(os.path.join(RAIZ, "data", "audio", arq), os.path.join(SAIDA, "audio", palavra.replace(" ", "_") + ".webm"))
    caminho_som = lambda p: f"caderno/audio/{p.replace(' ', '_')}.webm" if p in som else ""
    for x in numeros:
        x["audio"] = caminho_som(x["palavra"]) if not x["emPortugues"] else ""
    for x in desenhos + alfabeto:
        x["audio"] = caminho_som(x["palavra"])
    for g in glossario:
        for x in g["palavras"]:
            x["audio"] = caminho_som(x["palavra"])
    for par in opostos:
        for x in par:
            x["audio"] = caminho_som(x["palavra"])
    for s_ in sinonimos:
        for x in s_["palavras"]:
            x["audio"] = caminho_som(x["palavra"])

    with open(os.path.join(SAIDA, "caderno-dados.js"), "w", encoding="utf-8") as f:
        f.write("// Caderno de atividades Bororo: palavras com desenho, alfabeto para cobrir e glossário.\n")
        f.write("// Caminhos a partir de static/atividades/. Gerado por scripts/atividades/gerar_caderno.py:\n")
        f.write("// edite o script, não este arquivo.\n")
        for nome, val in (("CADERNO_DESENHOS", desenhos), ("CADERNO_ALFABETO", alfabeto),
                          ("CADERNO_GLOSSARIO", glossario), ("CADERNO_OPOSTOS", opostos),
                          ("CADERNO_SINONIMOS", sinonimos), ("CADERNO_FAUNA_OPOSTOS", fauna_opostos),
                          ("CADERNO_FAUNA_DOIS_NOMES", fauna_dois), ("CADERNO_NUMEROS", numeros)):
            f.write(f"window.{nome} = {json.dumps(val, ensure_ascii=False, indent=1)};\n")

    if "--sem-contornos" not in sys.argv:
        os.makedirs(os.path.join(SAIDA, "contornos"), exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            for x in desenhos:
                src = os.path.join(ATIV, x["cor"])
                objeto = src.endswith(".svg")
                if objeto:
                    png = os.path.join(tmp, x["palavra"] + ".png")
                    subprocess.run(["rsvg-convert", "-w", "800", src, "-o", png], check=True)
                    src = png
                contorno(src, os.path.join(ATIV, x["contorno"]), objeto=objeto)

    print(f"{len(som)} áudios:", ", ".join(f"{k}<-{v}" for k, v in sorted(som.items())))
    print(f"{len(opostos)} pares de opostos, {len(sinonimos)} pares de sinônimos")
    print(f"{len(desenhos)} desenhos, {sum(len(g['palavras']) for g in glossario)} palavras no glossário")
    for f in faltas:
        print("FORA (não confere no dicionário):", f)


if __name__ == "__main__":
    main()
