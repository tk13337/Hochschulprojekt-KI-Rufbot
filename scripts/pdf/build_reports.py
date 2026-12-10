"""Baut die Abgabe-Berichte (Anforderungen, Design, Testen) als HTML für den PDF-Druck.

Quelle sind die Berichtstexte in ``docs/abgabe/*.md``. Sie binden Abschnitte der Arbeitsdokumente
(``docs/requirements``, ``docs/architecture``, ``docs/testing``) über Kommentare ein, damit jeder
Inhalt nur an einer Stelle gepflegt wird::

    <!-- include: ../testing/TESTING.md | from: 2. Testfallkatalog | level: 1 | cards: 6 -->

* ``from``  – Überschrift (Anfang des Texts), deren Abschnitt eingebunden wird; ohne: ganze Datei ohne Titel
* ``to``    – Überschrift, vor der das Einbinden endet
* ``level`` – Ebene der Berichtsüberschrift, unter der der Abschnitt steht (Unterüberschriften folgen darunter)
* ``cards`` – Tabellen mit mindestens so vielen Spalten werden je Zeile als Steckbrief gesetzt
* ``skip``  – Überschriften (Anfang des Texts, mit ``;`` getrennt), deren Abschnitte ausgelassen werden

Einbindungen dürfen auch andere Berichtsquellen betreffen (deren Kopfdaten werden entfernt); so
entsteht das Gesamtdokument ``dokumentation.md`` aus den Einzelberichten.

``<!-- api-table -->`` setzt die aus dem Backend erzeugte Endpunktliste ein.
``<!-- part: Teil I | Titel -->`` setzt eine Trennseite für einen Teil (erscheint im Inhaltsverzeichnis).
``<!-- toc -->`` trennt im Stil ``thesis`` den Vorspann (z. B. Kurzfassung) vom Hauptteil: alles davor
steht vor dem Inhaltsverzeichnis.
Titelblatt-Angaben und Autorenanteile stehen in ``docs/abgabe/config.json``.

Aufruf: ``python scripts/pdf/build_reports.py`` (danach ``node scripts/pdf/render_pdf.mjs``),
oder beides zusammen über ``scripts/pdf/build_pdfs.ps1``.
"""

from __future__ import annotations

import html
import importlib
import json
import pkgutil
import re
import sys
from pathlib import Path

from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "docs" / "abgabe"
OUT = ROOT / "build" / "abgabe"
REPO_URL = "https://github.com/tk13337/Hochschulprojekt-KI-Rufbot/blob/main/"

INCLUDE = re.compile(r"^<!--\s*include:\s*(.+?)\s*-->\s*$")
HEADING = re.compile(r"^(#{1,6})\s+(.*)$")
NUMBER_PREFIX = re.compile(r"^(\d+(\.\d+)*\.?)\s+")
LINK = re.compile(r"(?<!!)\[([^\]]+)\]\(([^)\s]+)\)")
META_PREFIXES = ("**Projekt:**", "**Autorinnen/Autoren:**", "**Bezug:**", "**Stand:**", "**Durchführung:**")


# --------------------------------------------------------------------------- Einbinden


def _strip_number(text: str) -> str:
    return NUMBER_PREFIX.sub("", text.strip())


def _absolute_links(text: str, source: Path) -> str:
    """Relative Links auf Repository-Dateien werden zu GitHub-Adressen (im PDF anklickbar)."""

    def repl(m: re.Match) -> str:
        label, target = m.group(1), m.group(2)
        if target.startswith(("http://", "https://", "mailto:", "#")):
            return m.group(0)
        path, _, anchor = target.partition("#")
        resolved = (source.parent / path).resolve()
        try:
            rel = resolved.relative_to(ROOT).as_posix()
        except ValueError:
            return label
        return f"[{label}]({REPO_URL}{rel}{'#' + anchor if anchor else ''})"

    return LINK.sub(repl, text)


def _cards(lines: list[str], min_cols: int) -> list[str]:
    """Wandelt breite Tabellen in eine Folge kleiner Tabellen (eine je Zeile) um."""
    out: list[str] = []
    i = 0
    while i < len(lines):
        line = lines[i]
        is_table = line.startswith("|") and i + 1 < len(lines) and re.match(r"^\|(\s*:?-+:?\s*\|)+\s*$", lines[i + 1])
        if not is_table:
            out.append(line)
            i += 1
            continue
        header = [c.strip() for c in line.strip().strip("|").split("|")]
        j = i + 2
        rows = []
        while j < len(lines) and lines[j].startswith("|"):
            rows.append([c.strip() for c in lines[j].strip().strip("|").split("|")])
            j += 1
        if len(header) < min_cols:
            out.extend(lines[i:j])
        else:
            for row in rows:
                out.append(f'<div class="card-title">{html.escape(row[0].replace("**", ""))}</div>')
                out.append("")
                out.append("| | |")
                out.append("|---|---|")
                for name, value in zip(header[1:], row[1:], strict=False):
                    out.append(f"| **{name}** | {value} |")
                out.append("")
        i = j
    return out


def include(spec: str, base: Path) -> list[str]:
    """Liest einen Abschnitt einer Markdown-Datei und passt Überschriftenebenen an."""
    parts = [p.strip() for p in spec.split("|")]
    source = (base / parts[0]).resolve()
    opts = dict(p.split(":", 1) for p in parts[1:])
    opts = {k.strip(): v.strip() for k, v in opts.items()}
    text = source.read_text(encoding="utf-8")
    is_report = text.startswith("---")
    if is_report:
        text = front_matter(text)[1]  # eingebundene Berichtsquelle: Kopfdaten weglassen, sie hat keinen Titel
    lines = text.splitlines()

    in_code = False
    headings: list[tuple[int, int, str]] = []  # (Zeile, Ebene, Text)
    for n, line in enumerate(lines):
        if line.startswith("```"):
            in_code = not in_code
        m = None if in_code else HEADING.match(line)
        if m:
            headings.append((n, len(m.group(1)), _strip_number(m.group(2))))

    if "from" in opts:
        want = _strip_number(opts["from"])
        start = next(((n, lvl) for n, lvl, t in headings if t.startswith(want)), None)
        if start is None:
            raise SystemExit(f"Überschrift „{opts['from']}“ nicht in {source.name} gefunden")
        first, base_level = start[0] + 1, start[1]
        end = next((n for n, lvl, _ in headings if n > start[0] and lvl <= base_level), len(lines))
    else:
        first, base_level = (0 if is_report else headings[0][0] + 1), 1
        end = len(lines)
    if "to" in opts:
        want = _strip_number(opts["to"])
        end = min(end, next((n for n, _, t in headings if n >= first and t.startswith(want)), end))

    skips = [_strip_number(s) for s in opts.get("skip", "").split(";") if s.strip()]
    target = int(opts.get("level", "1"))
    out: list[str] = []
    skipping_level: int | None = None
    in_code = False
    for line in lines[first:end]:
        if line.startswith("```"):
            in_code = not in_code
        m = None if in_code else HEADING.match(line)
        if m:
            lvl, text = len(m.group(1)), _strip_number(m.group(2))
            if skipping_level is not None and lvl <= skipping_level:
                skipping_level = None
            if skipping_level is None and any(text.startswith(s) for s in skips):
                skipping_level = lvl
            if skipping_level is None:
                new_level = min(6, target + (lvl - base_level))
                out.append("#" * new_level + " " + text)
            continue
        if skipping_level is not None:
            continue
        if not in_code and line.strip() == "---":
            continue
        if not in_code and "from" not in opts and line.startswith(META_PREFIXES):
            continue  # Kopfzeilen des Arbeitsdokuments (Stand, Autoren, Bezug) stehen im Bericht auf dem Titelblatt
        out.append(line if in_code else _absolute_links(line, source))
    if "cards" in opts:
        out = _cards(out, int(opts["cards"]))
    return out


# --------------------------------------------------------------------------- Endpunktliste


def api_table() -> list[str]:
    """Erzeugt die Liste aller REST-Endpunkte mit Zugriffsschutz direkt aus dem Backend-Code."""
    sys.path.insert(0, str(ROOT / "backend"))
    routes_pkg = importlib.import_module("app.api.routes")

    def deps(dependant) -> set[str]:
        found: set[str] = set()
        for sub in dependant.dependencies:
            found.add(getattr(sub.call, "__name__", ""))
            found |= deps(sub)
        return found

    rows = []
    for info in sorted(pkgutil.iter_modules(routes_pkg.__path__), key=lambda m: m.name):
        module = importlib.import_module(f"app.api.routes.{info.name}")
        for route in module.router.routes:
            names = deps(route.dependant)
            if "require_admin" in names:
                access = "Admin"
            elif "get_current_user" in names:
                access = "Mitarbeitende"
            elif "get_voice_conversation_id" in names:
                access = "Gesprächs-Token"
            elif info.name == "cron":
                access = "Cron-Geheimnis"
            else:
                access = "öffentlich"
            doc = (route.endpoint.__doc__ or "").strip().split("\n")[0].replace("|", "/")
            for method in sorted(route.methods):
                rows.append(f"| `{method}` | `/api{route.path}` | {access} | {doc} |")
    head = ["| Methode | Pfad | Zugriff | Beschreibung (aus dem Docstring) |", "|---|---|---|---|"]
    note = [
        "",
        (
            f"_Automatisch aus dem Quellcode erzeugt ({len(rows)} Endpunkte). Die vollständige, maschinenlesbare "
            "Beschreibung mit allen Feldern liefert das Backend unter `/docs` (OpenAPI)._"
        ),
    ]
    return head + rows + note


# --------------------------------------------------------------------------- HTML


def front_matter(text: str) -> tuple[dict[str, str], str]:
    """Liest einfache ``schlüssel: wert``-Kopfdaten zwischen zwei ``---``-Zeilen."""
    if not text.startswith("---"):
        return {}, text
    head, _, body = text[3:].partition("\n---")
    meta = {}
    for line in head.strip().splitlines():
        key, _, value = line.partition(":")
        meta[key.strip()] = value.strip()
    return meta, body.lstrip("\n")


def expand(body: str | list[str]) -> str:
    """Setzt Einbindungen (auch verschachtelt) und die Endpunktliste ein; ersetzt Checklisten-Kästchen."""
    lines: list[str] = []
    for line in body.splitlines() if isinstance(body, str) else body:
        m = INCLUDE.match(line.strip())
        if m:
            lines.extend(expand(include(m.group(1), SRC)).splitlines())
        elif line.strip() == "<!-- api-table -->":
            lines.extend(api_table())
        else:
            lines.append(line)
    text = "\n".join(lines)
    return re.sub(r"^(\s*)- \[ \] ", r"\1- ☐ ", text, flags=re.MULTILINE)


def render(md_text: str) -> tuple[str, list[tuple[int, str, str]], list[tuple[str, str]]]:
    """Markdown → HTML. Nummeriert Überschriften, sammelt Verzeichnis und Abbildungen."""
    md = MarkdownIt("commonmark", {"html": True, "linkify": False}).enable("table").enable("strikethrough")
    tokens = md.parse(md_text)
    toc: list[tuple[int, str, str]] = []
    figures: list[tuple[str, str]] = []
    counters = [0, 0, 0, 0, 0, 0]
    last_heading = ""
    last_text = ""
    for i, tok in enumerate(tokens):
        if tok.type == "heading_open":
            level = int(tok.tag[1])
            inline = tokens[i + 1]
            title = inline.content
            unnumbered = title.endswith("{-}")
            if unnumbered:
                title = title[:-3].strip()
                number = ""
            else:
                counters[level - 1] += 1
                for k in range(level, 6):
                    counters[k] = 0
                number = ".".join(str(c) for c in counters[:level])
            anchor = f"s{len(toc) + 1}"
            tok.attrSet("id", anchor)
            inline.children = md.parseInline((f"{number}  " if number else "") + title)[0].children
            if level <= 3:
                # Inhaltsverzeichnis ohne Markdown-Code-Zeichen (`N` -> N), wie in der Überschrift dargestellt
                toc.append((level, number, title.replace("`", ""), anchor))
            last_heading = title
        elif tok.type == "inline":
            last_text = tok.content
        elif tok.type == "html_block" and tok.content.startswith("<!-- part:"):
            label, _, title = tok.content.strip()[len("<!-- part:") : -len("-->")].strip().partition("|")
            label, title = label.strip(), title.strip()
            anchor = f"s{len(toc) + 1}"
            toc.append((0, label, title, anchor))
            tok.content = (
                f'<section class="part" id="{anchor}"><div class="part-label">{html.escape(label)}</div>'
                f'<div class="part-title">{html.escape(title)}</div></section>\n'
            )
        elif tok.type == "fence" and tok.info.strip() == "mermaid":
            caption = last_text if last_text.rstrip().endswith(":") else last_heading
            caption = re.sub(r"[*`_]", "", caption).rstrip(":").strip()
            fig_id = f"fig{len(figures) + 1}"
            figures.append((fig_id, caption))
            tok.type = "html_block"
            tok.content = (
                f'<figure id="{fig_id}"><pre class="mermaid">{html.escape(tok.content)}</pre>'
                f"<figcaption>Abbildung {len(figures)}: {html.escape(caption)}</figcaption></figure>\n"
            )
    body = md.renderer.render(tokens, md.options, {})
    # Kurze Kennungen in der ersten Spalte (z. B. „US-01“, „SH-1“) nicht umbrechen.
    body = re.sub(
        r"<tr>\s*<td>((?:(?!</td>).){1,24}?)</td>",
        lambda m: (
            m.group(0).replace("<td>", '<td class="k">', 1)
            if len(re.sub(r"<[^>]+>", "", m.group(1))) <= 16
            else m.group(0)
        ),
        body,
    )
    return body, toc, figures


def page(meta: dict[str, str], config: dict, body_html: str, toc, figures) -> str:
    """Setzt Titelblatt, Verzeichnisse und Inhalt zu einer HTML-Seite zusammen."""
    doc = config["documents"][meta["file"]]
    authors = ", ".join(f"{a['name']} ({a['percent']})" for a in doc["authors"])
    thesis = meta.get("style") == "thesis"
    front_html, marker, main_html = body_html.partition("<!-- toc -->")
    if not marker:
        front_html, main_html = "", body_html
    front_ids = set(re.findall(r'id="(s\d+)"', front_html))
    toc = [entry for entry in toc if entry[3] not in front_ids]
    toc_html = "".join(
        f'<li class="l{lvl}"><a href="#{a}"><span class="num">{n}</span><span class="t">{html.escape(t)}</span>'
        f'<span class="pg" data-target="{a}"></span></a></li>'
        for lvl, n, t, a in toc
    )
    fig_html = "".join(
        f'<li><a href="#{fid}">Abbildung {k}: {html.escape(c)}</a></li>' for k, (fid, c) in enumerate(figures, 1)
    )
    team = "<br>".join(html.escape(m) for m in config["team"])
    css = (Path(__file__).parent / "report.css").read_text(encoding="utf-8")
    figure_list = (
        f'<section class="lists"><h2 class="plain">Abbildungsverzeichnis</h2><ol class="figs">{fig_html}</ol></section>'
        if figures
        else ""
    )
    head = f"""<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>{html.escape(meta["title"])}</title>
<style>{css}</style></head><body class="{"thesis" if thesis else "report"}">"""
    lists = (
        f'<section class="lists"><h2 class="plain">Inhaltsverzeichnis</h2><ol class="toc">{toc_html}</ol></section>'
        f"{figure_list}"
    )
    if thesis:
        return f"""{head}
{thesis_titlepage(meta, config, doc)}
<div class="front">{front_html}</div>
{lists}
<main><span class="main-start">MAINSTART</span>{main_html}</main>
{MERMAID_SCRIPT}
</body></html>"""
    return f"""{head}
<section class="titlepage">
  <div class="uni">{html.escape(config["university"])}<br>{html.escape(config["course"])}<br>{html.escape(config["lecturer"])}</div>
  <div class="title">
    <div class="kind">{html.escape(meta.get("kind", ""))}</div>
    <h1 class="plain">{html.escape(meta["title"])}</h1>
    <div class="subtitle">{html.escape(meta.get("subtitle", ""))}</div>
  </div>
  <table class="facts">
    <tr><th>Projekt</th><td>{html.escape(config["project"])}</td></tr>
    <tr><th>Team</th><td>{team}</td></tr>
    <tr><th>Autorinnen/Autoren und Anteil</th><td>{html.escape(authors)}</td></tr>
    <tr><th>Repository</th><td>{html.escape(config["repository"])}</td></tr>
    <tr><th>Online-Version</th><td>{html.escape(config["online"])}</td></tr>
    <tr><th>Stand</th><td>{html.escape(config["date"])}</td></tr>
  </table>
</section>
{lists}
<main>{main_html}</main>
{MERMAID_SCRIPT}
</body></html>"""


MERMAID_SCRIPT = """<script type="module">
  import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
  mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "strict",
    flowchart: { useMaxWidth: false, htmlLabels: true }, sequence: { useMaxWidth: false },
    er: { useMaxWidth: false }, class: { useMaxWidth: false }, state: { useMaxWidth: false } });
  try { await mermaid.run({ querySelector: ".mermaid" }); window.__MERMAID_ERROR__ = null; }
  catch (e) { window.__MERMAID_ERROR__ = String(e && e.message || e); }
  window.__MERMAID_DONE__ = true;
</script>"""


def thesis_titlepage(meta: dict[str, str], config: dict, doc: dict) -> str:
    """Titelblatt im Stil einer Abschlussarbeit."""
    authors = "".join(
        f"<tr><td>{html.escape(a['name'])}</td><td>Anteil {html.escape(a['percent'])}</td></tr>" for a in doc["authors"]
    )
    e = html.escape
    return f"""<section class="titlepage thesis-title">
  <div class="uni">{e(config["university"])}</div>
  <div class="kind">{e(meta.get("kind", ""))}</div>
  <h1 class="plain">{e(meta["title"]).replace("KI-", "KI‑")}</h1>
  <div class="subtitle">{e(meta.get("subtitle", ""))}</div>
  <div class="context">im Modul {e(config["course"])}</div>
  <div class="by">vorgelegt von</div>
  <table class="authors">{authors}</table>
  <table class="facts">
    <tr><th>Betreuer</th><td>{e(config["lecturer"])}</td></tr>
    <tr><th>Projekt</th><td>{e(config["project"])}</td></tr>
    <tr><th>Repository</th><td>{e(config["repository"])}</td></tr>
    <tr><th>Online-Version</th><td>{e(config["online"])}</td></tr>
  </table>
  <div class="place">Flensburg, {e(config["date"])}</div>
</section>"""


def main() -> None:
    """Erzeugt je Berichtsquelle eine HTML-Datei in ``build/abgabe``."""
    config = json.loads((SRC / "config.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    built = []
    for source in sorted(SRC.glob("*.md")):
        meta, body = front_matter(source.read_text(encoding="utf-8"))
        if "file" not in meta:
            continue
        body_html, toc, figures = render(expand(body))
        target = OUT / f"{meta['file']}.html"
        target.write_text(page(meta, config, body_html, toc, figures), encoding="utf-8")
        built.append(
            {
                "html": str(target),
                "pdf": f"{config['file_prefix']}_{meta['file']}.pdf",
                "page_numbers": meta.get("style") == "thesis",
            }
        )
        print(f"{source.name}: {len(toc)} Überschriften, {len(figures)} Abbildungen → {target.relative_to(ROOT)}")
    (OUT / "manifest.json").write_text(json.dumps(built, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
