"""Erzeugt Projektstatistiken aus der Git-Historie (PR-23) als Markdown.

Aufruf im Repository-Ordner:
    python scripts/git_stats.py > docs/management/PROJECT_STATISTICS.md

Ausgewertet werden alle Commits auf dem aktuellen Branch:
Commits und geänderte Zeilen je Person, Verlauf je Tag, Bereiche (Backend, Frontend, Tests, Doku),
Art der Commits (aus der Commit-Nachricht) und Hauptbeitragende je Datei. Kein Netzzugriff,
nur lokales ``git``.
"""

from __future__ import annotations

import subprocess
from collections import Counter, defaultdict
from datetime import date
from itertools import pairwise

SEP = "\x1f"

AREAS = [
    ("Tests", ("backend/tests/", "frontend/tests/", "frontend/e2e/")),
    ("Dokumentation", ("docs/", "README.md", "frontend/README.md")),
    ("Backend", ("backend/",)),
    ("Frontend", ("frontend/",)),
    ("Sprach-KI-Konfiguration", ("voice-agent/",)),
    ("Infrastruktur/CI", (".github/", "scripts/")),
]

KINDS = [
    # englische und (seit dem 13.12.2026) deutsche Commit-Nachrichten
    ("Fehlerbehebung", ("fix", "defect", "crash", "behoben", "repariert", "def-")),
    ("Dokumentation", ("doc", "readme", "guideline", "bericht", "abgabe")),
    ("Test", ("test",)),
    ("Deployment", ("deploy", "vercel", "neon", "init_remote")),
]

# Generierte Dateien verzerren die Zeilenstatistik und werden ausgelassen.
SKIP = ("package-lock.json", ".svg", ".ico", ".png")


def git(*args: str) -> str:
    """Führt einen git-Befehl aus und gibt die Ausgabe als Text zurück."""
    return subprocess.run(["git", *args], capture_output=True, text=True, encoding="utf-8", check=True).stdout


def area_of(path: str) -> str:
    """Ordnet einen Dateipfad einem Bereich zu (erster passender Präfix gewinnt)."""
    for name, prefixes in AREAS:
        if path.startswith(prefixes):
            return name
    return "Sonstiges"


def kind_of(subject: str) -> str:
    """Leitet die Art eines Commits grob aus der Nachricht ab."""
    low = subject.lower()
    for name, words in KINDS:
        if any(w in low for w in words):
            return name
    return "Funktion"


def collect() -> list[dict]:
    """Liest alle Commits mit Autor, Datum, Betreff und geänderten Zeilen je Datei."""
    raw = git("log", "--reverse", "--numstat", "--date=short", f"--pretty=format:@@{SEP}%h{SEP}%an{SEP}%ad{SEP}%s")
    commits: list[dict] = []
    for line in raw.splitlines():
        if line.startswith("@@" + SEP):
            _, sha, author, day, subject = line.split(SEP, 4)
            commits.append({"sha": sha, "author": author, "day": day, "subject": subject, "files": []})
        elif line.strip() and commits:
            added, deleted, path = line.split("\t", 2)
            if added == "-" or path.endswith(SKIP):
                continue
            commits[-1]["files"].append((path, int(added), int(deleted)))
    return commits


def table(header: list[str], rows: list[list[object]]) -> str:
    """Formatiert eine Markdown-Tabelle."""
    out = ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
    out += ["| " + " | ".join(str(c) for c in row) + " |" for row in rows]
    return "\n".join(out)


def main() -> None:
    """Gibt den Statistikbericht auf der Standardausgabe aus."""
    commits = collect()
    if not commits:
        print("Keine Commits gefunden.")
        return

    per_author: dict[str, Counter] = defaultdict(Counter)
    per_day: dict[str, Counter] = defaultdict(Counter)
    per_area: dict[str, Counter] = defaultdict(Counter)
    per_area_author: dict[tuple[str, str], int] = Counter()
    kinds: Counter = Counter()
    file_owner: dict[str, Counter] = defaultdict(Counter)

    for c in commits:
        a = c["author"]
        per_author[a]["commits"] += 1
        per_day[c["day"]]["commits"] += 1
        kinds[kind_of(c["subject"])] += 1
        for path, add, dele in c["files"]:
            per_author[a]["added"] += add
            per_author[a]["deleted"] += dele
            per_day[c["day"]]["added"] += add
            per_day[c["day"]]["deleted"] += dele
            area = area_of(path)
            per_area[area]["added"] += add
            per_area[area]["deleted"] += dele
            per_area_author[(area, a)] += add + dele
            file_owner[path][a] += add + dele

    total_commits = len(commits)
    total_added = sum(v["added"] for v in per_author.values())
    first, last = commits[0]["day"], commits[-1]["day"]
    span = (date.fromisoformat(last) - date.fromisoformat(first)).days + 1

    print("# Projektstatistik (aus Git)\n")
    print(f"_Automatisch erzeugt mit `scripts/git_stats.py` am {date.today():%d.%m.%Y}. Nicht von Hand bearbeiten._\n")
    print(
        f"**Zeitraum:** {first} bis {last} ({span} Tage) · **Commits:** {total_commits} · "
        f"**Aktive Tage:** {len(per_day)} · **Hinzugefügte Zeilen:** {total_added}\n"
    )
    print("Generierte Dateien (`package-lock.json`, Bilder) sind nicht mitgezählt.\n")

    print("## Beiträge je Person\n")
    rows = []
    for a, v in sorted(per_author.items(), key=lambda kv: -kv[1]["commits"]):
        share = 100 * (v["added"] + v["deleted"]) / max(1, sum(x["added"] + x["deleted"] for x in per_author.values()))
        rows.append(
            [a, v["commits"], f"{100 * v['commits'] / total_commits:.0f} %", v["added"], v["deleted"], f"{share:.0f} %"]
        )
    print(table(["Person (Git-Name)", "Commits", "Anteil Commits", "+ Zeilen", "− Zeilen", "Anteil Zeilen"], rows))

    print("\n## Verlauf je Tag und Codezuwachs\n")
    rows, size = [], 0
    for d, v in sorted(per_day.items()):
        size += v["added"] - v["deleted"]
        rows.append([d, v["commits"], v["added"], v["deleted"], size])
    print(table(["Datum", "Commits", "+ Zeilen", "− Zeilen", "Umfang danach (Zeilen gesamt)"], rows))

    days = sorted(date.fromisoformat(d) for d in per_day)
    gaps = [(b - a).days for a, b in pairwise(days)]
    print("\n## Commit-Frequenz\n")
    freq = [
        ["Commits gesamt", total_commits],
        ["Tage mit Commits", f"{len(days)} von {span}"],
        ["Commits je aktivem Tag (Durchschnitt)", f"{total_commits / len(days):.1f}"],
        ["Meiste Commits an einem Tag", max(v["commits"] for v in per_day.values())],
        ["Längste Pause zwischen zwei Commit-Tagen", f"{max(gaps) if gaps else 0} Tage"],
    ]
    print(table(["Kennzahl", "Wert"], freq))

    print("\n## Bereiche\n")
    authors = sorted(per_author)
    rows = []
    for area, _ in [*AREAS, ("Sonstiges", ())]:
        if area in per_area:
            v = per_area[area]
            rows.append([area, v["added"], v["deleted"], *[per_area_author[(area, a)] for a in authors]])
    print(table(["Bereich", "+ Zeilen", "− Zeilen", *[f"geändert von {a}" for a in authors]], rows))

    print("\n## Art der Commits (aus der Nachricht abgeleitet)\n")
    print(table(["Art", "Commits"], [[k, n] for k, n in kinds.most_common()]))

    print("\n## Hauptbeitragende je Datei (20 meistgeänderte Dateien)\n")
    busiest = sorted(file_owner.items(), key=lambda kv: -sum(kv[1].values()))[:20]
    rows = [[f"`{p}`", sum(c.values()), c.most_common(1)[0][0]] for p, c in busiest]
    print(table(["Datei", "geänderte Zeilen", "Hauptbeitragende/r"], rows))

    print("\n## Alle Commits\n")
    rows = [[c["day"], f"`{c['sha']}`", c["author"], c["subject"].replace("|", "/")] for c in reversed(commits)]
    print(table(["Datum", "Commit", "Person", "Nachricht"], rows))


if __name__ == "__main__":
    main()
