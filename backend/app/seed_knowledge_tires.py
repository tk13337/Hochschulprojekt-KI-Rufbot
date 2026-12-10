"""Typische Reifengrößen gängiger Modelle für die Wissensbasis (Fragen wie „Ich habe einen Golf, welche
Reifengröße brauche ich?“).

Anders als die übrigen Testdaten sind diese Angaben **nicht erfunden**. Sie wurden im Dezember 2026
recherchiert, vor allem aus den Modelltabellen von Continental und reifen.com, ergänzt um eine
Mercedes-Freigabeliste und eine BMW-Händlerpreisliste. Die Quellen ordnen die Größen nicht immer
gleich den Ausstattungen zu. Deshalb nennt jeder Eintrag nur übliche Größen je Generation und
verweist für die verbindliche Größe auf Fahrzeugschein und Reifen. Modelle, bei denen sich die
Quellen widersprachen (z. B. Ford Fiesta), sind nicht aufgenommen.
"""

from app.models.enums import KnowledgeCategory

K = KnowledgeCategory

HINWEIS = (
    " Die genaue Größe hängt von Baujahr, Motor und Ausstattung ab. Verbindlich ist die Angabe im "
    "Fahrzeugschein (Feld 15.1 vorne, 15.2 hinten) oder auf dem Reifen selbst. Beim Termin prüfen wir sie gern."
)

COMMON_KEYWORDS = "reifengröße, reifengrößen, reifen, größe, dimension, felge, felgen, zoll, welche reifen, passen"


def _entry(model: str, text: str, keywords: str) -> tuple[KnowledgeCategory, str, str, str]:
    return (K.FAQ, f"Reifengrößen {model}", text + HINWEIS, f"{keywords}, {COMMON_KEYWORDS}")


KNOWLEDGE_TIRES: list[tuple[KnowledgeCategory, str, str, str]] = [
    (
        K.FAQ,
        "Welche Reifengröße hat mein Auto?",
        "Die Reifengröße steht auf der Reifenflanke, zum Beispiel 205/55 R16 91V: 205 Millimeter Breite, "
        "55 Prozent Querschnitt, R für Radialreifen und 16 Zoll Felgendurchmesser; dahinter folgen Tragfähigkeit "
        "und Geschwindigkeitsindex. Verbindlich steht die Größe im Fahrzeugschein (Zulassungsbescheinigung Teil I) "
        "in Feld 15.1 für die Vorderachse und 15.2 für die Hinterachse. Weitere zugelassene Größen stehen im "
        "CoC-Dokument. Oft klebt die Angabe auch im Rahmen der Fahrertür oder im Tankdeckel. Für viele gängige "
        "Modelle können wir Ihnen die üblichen Größen nennen; beim Termin prüfen wir die Größe gern für Sie.",
        f"fahrzeugschein, zulassungsbescheinigung, 15.1, 15.2, ablesen, herausfinden, wo steht, {COMMON_KEYWORDS}",
    ),
    _entry(
        "VW Golf",
        "Golf 8 (ab 2020): meist 205/55 R16, mit 17-Zoll-Felgen 225/45 R17, GTI und GTE 225/40 R18, GTI Clubsport "
        "und Golf R 235/35 R19. Golf 7 (2012 bis 2020): 195/65 R15 bei Basismodellen, am häufigsten 205/55 R16, "
        "sportlichere Ausstattungen 225/45 R17, GTI und R auch 225/40 R18.",
        "golf, vw golf, golf 7, golf 8, golf vii, golf viii, gti, volkswagen, vw",
    ),
    _entry(
        "VW Polo",
        "Polo der sechsten Generation (ab 2017): 185/65 R15 bei Basismodellen, 195/55 R16 oder 185/60 R16 mit "
        "16-Zoll-Felgen, GTI und R-Line 215/45 R17.",
        "polo, vw polo, polo 6, gti, volkswagen, vw",
    ),
    _entry(
        "VW Passat",
        "Passat B8 (ab 2014): 215/60 R16 bei Basismodellen, 215/55 R17 bei mittleren Ausstattungen, R-Line und GTE "
        "235/45 R18, vereinzelt 235/40 R19.",
        "passat, vw passat, passat b8, variant, volkswagen, vw",
    ),
    _entry(
        "VW Tiguan",
        "Tiguan der zweiten Generation (2016 bis 2024): 215/65 R17, R-Line 235/55 R18, Topausstattungen 235/50 R19.",
        "tiguan, vw tiguan, suv, volkswagen, vw",
    ),
    _entry(
        "VW T-Roc",
        "T-Roc (ab 2017): 215/60 R16 bei Basismodellen, 215/55 R17 bei mittleren Ausstattungen, Sport und R-Line "
        "215/50 R18, R-Line und T-Roc R auch 225/40 R19.",
        "t-roc, troc, t roc, vw t-roc, suv, volkswagen, vw",
    ),
    _entry(
        "Opel Corsa",
        "Corsa F (ab 2019): 185/65 R15 bei Basismodellen, 195/55 R16 bei mittleren Ausstattungen und beim "
        "Corsa Electric, GS 205/45 R17.",
        "corsa, opel corsa, corsa f, corsa e, opel",
    ),
    _entry(
        "Opel Astra",
        "Astra L (aktuelle Generation): 205/55 R16 bei Basismodellen, 225/45 R17 bei mittleren Ausstattungen, "
        "GS und GSe 225/40 R18.",
        "astra, opel astra, astra l, opel",
    ),
    _entry(
        "Ford Focus",
        "Focus der vierten Generation (ab 2018): 205/60 R16 und 215/50 R17 sind am häufigsten, ST-Line mit "
        "18-Zoll-Felgen 235/40 R18, Focus ST 235/35 R19.",
        "focus, ford focus, focus 4, st-line, ford",
    ),
    _entry(
        "Skoda Octavia",
        "Octavia der vierten Generation (ab 2020): 205/55 R16 oder 205/60 R16, mit 17-Zoll-Felgen 205/55 R17 oder "
        "225/45 R17, Octavia RS 225/40 R18.",
        "octavia, skoda octavia, octavia 4, combi, rs, skoda",
    ),
    _entry(
        "Audi A3",
        "A3 der Baureihe 8Y (ab 2020): 205/55 R16 bei Basismodellen, 225/45 R17 bei mittleren Ausstattungen, "
        "S line 225/40 R18.",
        "a3, audi a3, 8y, sportback, audi",
    ),
    _entry(
        "Audi A4",
        "A4 der Baureihe B9 (ab 2015): 205/60 R16 bei Basismodellen, 225/50 R17 bei design und sport, "
        "S line 245/40 R18.",
        "a4, audi a4, b9, avant, audi",
    ),
    _entry(
        "BMW 3er",
        "3er der Baureihe G20 und Touring G21: 205/60 R16 bei Basismodellen, häufig 225/50 R17. Sportliche "
        "Versionen fahren Mischbereifung, zum Beispiel vorne 225/45 R18 und hinten 255/40 R18 – dann sind vorne "
        "und hinten unterschiedliche Größen nötig.",
        "3er, 3er bmw, bmw 3er, dreier, g20, g21, touring, 320, 318, bmw",
    ),
    _entry(
        "Mercedes A-Klasse",
        "A-Klasse W177 (ab 2018): 205/60 R16 bei Basismodellen wie A 180 d und A 200, Style und Progressive "
        "205/55 R17, AMG Line 225/45 R18.",
        "a-klasse, a klasse, aklasse, w177, a180, a200, mercedes, benz",
    ),
    _entry(
        "Mercedes C-Klasse",
        "C-Klasse W206 (ab 2021): Avantgarde 225/50 R17. AMG Line mit Mischbereifung vorne 225/45 R18 und hinten "
        "245/40 R18 – dann sind vorne und hinten unterschiedliche Größen nötig.",
        "c-klasse, c klasse, cklasse, w206, c200, c220, mercedes, benz",
    ),
]
