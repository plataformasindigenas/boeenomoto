"""Gera o pacote de depósito da Enciclopédia Bororo para o Zenodo.

Uso:
    python scripts/zenodo_snapshot.py 0.2.0 [--data AAAA-MM-DD] [--novidades arquivo.md]

Produz em dist/:
    enciclopedia-bororo-v<versão>/
        README.md                  (descrição, critérios, direitos, como citar)
        MANIFESTO.tsv              (id, título, SHA-256 de cada verbete; commit de origem)
        enciclopedia-bororo.html   (todos os verbetes num volume único)
        verbetes/*.md              (cópia de data/encyclopedia/*.md)
    enciclopedia-bororo-v<versão>.zip

O README cita o DOI de conceito (todas as versões); o DOI da versão só existe
depois de publicada e aparece na própria página do Zenodo.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import html
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

import markdown
import yaml

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "encyclopedia"
DIST = ROOT / "dist"
CONCEPT_DOI = "10.5281/zenodo.25305039"

WIKILINK = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")

CSS = (
    "body{max-width:46rem;margin:2rem auto;padding:0 1rem;font:17px/1.55 Georgia,serif;color:#111}"
    "h1{font-size:1.7rem}article{border-top:1px solid #ddd;padding-top:.6rem}"
    "h2{font-size:1.25rem;margin:.4rem 0}table{border-collapse:collapse}"
    "td,th{border:1px solid #ccc;padding:2px 6px}"
)


def read_entry(path: Path) -> tuple[dict, str]:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---"):
        return {}, text
    _, fm, body = text.split("---", 2)
    return yaml.safe_load(fm) or {}, body.lstrip("\n")


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def render(body: str) -> str:
    def link(m: re.Match) -> str:
        target, label = m.group(1).strip(), (m.group(2) or m.group(1)).strip()
        return f'<a href="#{html.escape(target)}">{html.escape(label)}</a>'

    body = WIKILINK.sub(link, body)
    return markdown.markdown(body, extensions=["tables"])


README = """# Enciclopédia Bororo, vol. I — edição digital revista e atualizada

**Versão {versao} ({data_br})**

César Albisetti e Ângelo Jayme Venturelli. Organização da edição atualizada: Fabrício Ferraz Gerardi (UNIFACC-MT; ORCID 0000-0002-1438-7336).

Obra original: Albisetti, César; Venturelli, Ângelo Jayme. *Enciclopédia Bororo*, vol. I. Campo Grande: Museu Regional Dom Bosco, 1962.

## O que é esta edição

Edição digital do volume I (alfabético) da *Enciclopédia Bororo*, mantida no repositório Boe Eno Moto
(https://github.com/plataformasindigenas/boeenomoto, pasta `data/encyclopedia`) e publicada em
https://boeenomoto.terradoc.org. Cada versão depositada no Zenodo é um retrato fixo dessa pasta; o
commit de origem e a soma SHA-256 de cada verbete estão em `MANIFESTO.tsv`.
{novidades}
## Critérios editoriais

- Português atualizado: grafia moderna; *indígena* em vez de *índio*, *casa* em vez de *choupana*,
  *povo* em vez de *tribo*, *narrativa tradicional* em vez de *lenda*, *não indígena* em vez de
  *civilizado*/*branco* (quando se refere a pessoas), *crença* em vez de *superstição*, *os Bororo*
  com maiúscula. Nomes próprios e de instituições são mantidos como no original.
- Bororo sem diacríticos da grafia de 1962 (č → c, ǰ → j), sem hífens nem apóstrofos, e com *u* no
  lugar de *y*.
- Nos exemplos, apenas a tradução corrente.
- Entram os verbetes de conteúdo enciclopédico; entradas apenas lexicais ficam para o dicionário.
- Verbetes podem ser revistos ou reescritos à luz da pesquisa linguística e antropológica recente, e
  a edição acolhe artigos novos (com autoria indicada no próprio verbete).
- Conhecimento restrito (rituais, saberes de clã ou de gênero, os mortos) segue as regras de
  `CULTURA.md` do repositório.

## Conteúdo do pacote

- `verbetes/` — um arquivo Markdown por verbete (frontmatter YAML + texto); {n} verbetes.
- `enciclopedia-bororo.html` — todos os verbetes num volume único, em ordem alfabética.
- `MANIFESTO.tsv` — lista dos verbetes com SHA-256 e o commit de origem.

## Direitos

O texto de 1962 pertence aos detentores dos direitos da edição original (Albisetti & Venturelli;
Museu Regional Dom Bosco). As contribuições da edição atualizada (© 2026 Fabrício Ferraz Gerardi e
autores dos artigos indicados) estão sob a licença Creative Commons
Atribuição-NãoComercial-CompartilhaIgual 4.0 Internacional (CC BY-NC-SA 4.0,
https://creativecommons.org/licenses/by-nc-sa/4.0/). O conteúdo inclui conhecimento coletivo do povo
Bororo; seu uso deve respeitar os direitos culturais desse povo.

## Como citar

Albisetti, César; Venturelli, Ângelo Jayme; Ferraz Gerardi, Fabrício (org.). *Enciclopédia Bororo,
vol. I: edição digital revista e atualizada*. Versão {versao}. Zenodo, {ano}. DOI: [{doi}](https://doi.org/{doi}).

O DOI acima reúne todas as versões e leva sempre à mais recente; o DOI desta versão específica está
na página do registro no Zenodo.
"""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("versao")
    ap.add_argument("--data", default=dt.date.today().isoformat())
    ap.add_argument("--novidades", type=Path, help="Markdown com as novidades desta versão")
    a = ap.parse_args()

    name = f"enciclopedia-bororo-v{a.versao}"
    out = DIST / name
    if out.exists():
        shutil.rmtree(out)
    (out / "verbetes").mkdir(parents=True)

    commit = git("rev-parse", "HEAD")
    dirty = bool(git("status", "--porcelain", "--", "data/encyclopedia"))

    entries = []
    for p in sorted(SRC.glob("*.md")):
        fm, body = read_entry(p)
        eid = fm.get("id") or p.stem
        title = str(fm.get("title") or eid)
        raw = p.read_bytes()
        (out / "verbetes" / p.name).write_bytes(raw)
        entries.append((eid, title, hashlib.sha256(raw).hexdigest(), body))

    with open(out / "MANIFESTO.tsv", "w", encoding="utf-8") as f:
        f.write(f"# commit\t{commit}{' (com alterações não commitadas)' if dirty else ''}\n")
        f.write(f"# gerado\t{a.data}\n")
        f.write("id\ttitulo\tsha256\n")
        for eid, title, sha, _ in entries:
            f.write(f"{eid}\t{title}\t{sha}\n")

    titulo = f"Enciclopédia Bororo, vol. I — edição digital revista e atualizada (v{a.versao})"
    parts = [
        f'<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8"><title>{titulo}</title>\n'
        f"<style>{CSS}</style></head><body>\n<h1>{titulo}</h1>"
        "<p>César Albisetti e Ângelo Jayme Venturelli. Organização da edição atualizada: Fabrício Ferraz "
        f"Gerardi. {len(entries)} verbetes. Gerado do commit {commit[:7]} do repositório "
        "plataformasindigenas/boeenomoto.</p>\n"
    ]
    for eid, title, _, body in sorted(entries, key=lambda e: (e[1].casefold(), e[0])):
        parts.append(f'<article id="{html.escape(eid)}"><h2>{html.escape(title)}</h2>{render(body)}</article>')
    parts.append("</body></html>")
    (out / "enciclopedia-bororo.html").write_text("".join(parts), encoding="utf-8")

    data = dt.date.fromisoformat(a.data)
    novidades = ""
    if a.novidades:
        novidades = "\n## Novidades desta versão\n\n" + a.novidades.read_text(encoding="utf-8").strip() + "\n"
    (out / "README.md").write_text(
        README.format(
            versao=a.versao,
            data_br=data.strftime("%d/%m/%Y"),
            ano=data.year,
            doi=CONCEPT_DOI,
            n=len(entries),
            novidades=novidades,
        ),
        encoding="utf-8",
    )

    zpath = DIST / f"{name}.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(DIST).as_posix())
    print(f"{zpath} ({zpath.stat().st_size} bytes, {len(entries)} verbetes, commit {commit[:7]}{', sujo' if dirty else ''})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
