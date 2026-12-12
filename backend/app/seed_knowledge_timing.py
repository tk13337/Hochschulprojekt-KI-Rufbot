"""Zahnriemen oder Steuerkette: Antriebsart und Wechselintervalle gängiger Motoren für die Wissensbasis
(„Hat mein Golf einen Zahnriemen, und wann muss er gewechselt werden?“).

Wie Ölmengen und Reifengrößen sind diese Angaben **nicht erfunden**. Sie wurden im Dezember 2026 aus den
Inspektionsseiten von repareo.de abgelesen (je Modell eine Seite, z. B. repareo.de/inspektion-vw-golf-7/;
Tabellenzeile „Art der Motorsteuerung“ und „Wechselintervall“ je Motor). Der allgemeine Eintrag stützt sich auf
Ratgeber von ADAC, auto motor und sport und Auto Bild.

Regeln bei der Übernahme:
* Nur Zeilen und Sätze, die wörtlich auf der Seite stehen. Was nur im gekürzten Teil einer langen Seite stand,
  ist nicht übernommen.
* Widersprachen sich Tabelle und Text derselben Seite (z. B. Polo VI 1.5 TSI, Captur 1.2 TCe, A4 1.4 TFSI),
  ist der Motor weggelassen.
* Bei Steuerketten nennt die Quelle kein Intervall („unbekannt“); die Einträge sagen dann, dass es keinen
  festen Wechsel gibt.
* Weil ein falsches Intervall einen Motorschaden zur Folge haben kann, verweist jeder Eintrag auf
  Serviceheft und Fahrzeugdaten.
"""

from app.models.enums import KnowledgeCategory
from app.seed_knowledge_oil import kw

K = KnowledgeCategory

HINWEIS = (
    " Ob Ihr Motor einen Zahnriemen oder eine Steuerkette hat, prüfen wir anhand Ihrer Fahrzeugdaten; "
    "verbindlich ist das Intervall im Serviceheft. Gezählt wird, was zuerst erreicht ist, Kilometer oder Jahre. "
    "Den Zahnriemenwechsel machen wir gern, vorher erhalten Sie einen kostenlosen Kostenvoranschlag."
)

COMMON_KEYWORDS = (
    "zahnriemen, steuerkette, kette, zahnriemenwechsel, wechsel, wechseln, intervall, motorsteuerung, "
    "riemen, wann, kilometer, motor"
)

# Satz für die VW-Benziner TSI/TFSI der Baureihe EA211, wörtlich so auf mehreren Seiten der Quelle
VW_TSI = (
    "Bei den TSI-Benzinern mit Zahnriemen schreibt der Hersteller keinen festen Wechsel vor; ab 240.000 km wird "
    "der Zahnriemen alle 30.000 km geprüft."
)


def _entry(model: str, text: str, keywords: str) -> tuple[KnowledgeCategory, str, str, str]:
    return (K.FAQ, f"Zahnriemen {model}", text + HINWEIS, f"{keywords}, {COMMON_KEYWORDS}")


KNOWLEDGE_TIMING: list[tuple[KnowledgeCategory, str, str, str]] = [
    (
        K.FAQ,
        "Steuerkette oder Zahnriemen: Was ist der Unterschied?",
        "Zahnriemen und Steuerkette steuern beide die Ventile des Motors. Ein Zahnriemen muss nach einer festen "
        "Kilometerzahl oder nach einigen Jahren gewechselt werden, je nachdem, was zuerst eintritt; das Intervall "
        "steht im Serviceheft. Reißt er, entsteht bei den meisten Motoren ein schwerer Motorschaden, deshalb den "
        "Wechsel nicht aufschieben. Beim Wechsel werden meist auch Spann- und Umlenkrollen und oft die "
        "Wasserpumpe erneuert. Eine Steuerkette hat in der Regel kein festes Wechselintervall und hält oft ein "
        "Autoleben lang, kann aber verschleißen; ein Rasseln nach dem Kaltstart ist ein Warnzeichen. Wenn Sie uns "
        "Modell, Baujahr und Motor nennen, sagen wir Ihnen, was in Ihrem Auto verbaut ist." + HINWEIS,
        f"unterschied, was ist, rasseln, rasselt, gerissen, reißt, motorschaden, wasserpumpe, {COMMON_KEYWORDS}",
    ),
    # --- Volkswagen-Konzern ---------------------------------------------------
    _entry(
        "VW Golf",
        f"Golf 7 und Golf 8 mit 2.0 TDI ({kw(81)} bis {kw(110)}): Zahnriemen, Wechsel alle 210.000 km. Golf 7 R: "
        "Steuerkette, kein festes Wechselintervall.",
        "golf, vw golf, golf 7, golf 8, tdi, tsi, golf r, volkswagen, vw",
    ),
    _entry(
        "VW Polo",
        f"Polo 6R (2009 bis 2017): 1.4 TDI Zahnriemen, Wechsel alle 210.000 km; 1.0 ({kw(55)}) Zahnriemen ohne "
        "vorgeschriebenes Wechselintervall. Für den Polo ab 2017 widersprechen sich unsere Quellen.",
        "polo, vw polo, polo 6r, tdi, tsi, volkswagen, vw",
    ),
    _entry(
        "VW Passat",
        "Passat B8 (ab 2014) mit 2.0 TDI: Zahnriemen, Wechsel alle 210.000 km samt Spanner.",
        "passat, vw passat, b8, alltrack, variant, tdi, volkswagen, vw",
    ),
    _entry(
        "VW Tiguan",
        "Tiguan 2 und Allspace (ab 2016) mit 2.0 TDI: Zahnriemen, Wechsel alle 210.000 km samt Spanner. Tiguan 1 "
        f"(2007 bis 2016) mit 2.0 TDI: Zahnriemen, Wechsel alle 180.000 km. {VW_TSI}",
        "tiguan, vw tiguan, allspace, tdi, tsi, volkswagen, vw",
    ),
    _entry(
        "Skoda Octavia",
        f"Octavia 3 (2012 bis 2020) mit 1.0, 1.2 und 1.4 TSI: Zahnriemen ohne vorgeschriebenes Wechselintervall. "
        f"{VW_TSI} Für die Octavia 4 (ab 2020) liegen uns noch keine geprüften Angaben vor.",
        "octavia, skoda octavia, škoda, skoda, tsi, tdi",
    ),
    _entry(
        "Skoda Fabia",
        f"Fabia 3 (2014 bis 2021): Benziner 1.0, 1.2 TSI und 1.6 mit Zahnriemen ohne vorgeschriebenes "
        f"Wechselintervall; 1.4 TDI Zahnriemen, Wechsel alle 210.000 km. {VW_TSI}",
        "fabia, skoda fabia, škoda, skoda, tsi, tdi",
    ),
    _entry(
        "Audi A3",
        "A3 8V (2012 bis 2020) mit 1.0 TFSI, 1.2 TFSI, 1.6 TDI und 2.0 TDI: Zahnriemen, Wechsel alle 210.000 km. "
        "S3 und RS3: Steuerkette, kein festes Wechselintervall. A3 8P (2003 bis 2013) mit 2.0 TDI "
        f"({kw(120)}): Zahnriemen, Wechsel alle 150.000 km.",
        "a3, audi a3, 8v, 8p, sportback, tfsi, tdi, s3, rs3, audi",
    ),
    _entry(
        "Audi A4",
        "A4 B9 (ab 2015) mit 2.0 TFSI und 3.0 TDI: Steuerkette, kein festes Wechselintervall. Für die "
        "2.0-TDI-Motoren und den 1.4 TFSI prüfen wir das Intervall anhand Ihrer Fahrzeugdaten.",
        "a4, audi a4, b9, avant, allroad, tfsi, tdi, audi",
    ),
    # --- BMW, Mercedes-Benz, Toyota, Kia --------------------------------------
    _entry(
        "BMW",
        "BMW 1er F21 (ab 2011, z. B. 116d, 118i, 120d) und X1 E84 und F48 (z. B. sDrive18d, xDrive20d, xDrive25i) "
        "haben eine Steuerkette und kein festes Wechselintervall. Beim 3er Touring F31 gilt das laut unserer Quelle "
        "für 335i, 340i und 335d; für die übrigen 3er-Motoren prüfen wir es anhand Ihrer Fahrzeugdaten.",
        "bmw, 1er, 3er, x1, dreier, einser, f20, f21, f30, f31, f48, e84, 118i, 118d, 320d, 320i, 330i, bmw",
    ),
    _entry(
        "Mercedes A-Klasse",
        "A-Klasse W177 (ab 2018): A 200 d, A 220 d sowie AMG A 35 und A 45 mit Steuerkette, kein festes "
        "Wechselintervall. Für die übrigen Motoren prüfen wir es anhand Ihrer Fahrzeugdaten.",
        "a-klasse, a klasse, aklasse, w177, a200, a 200, a220, mercedes, benz",
    ),
    _entry(
        "Mercedes C-Klasse",
        "C-Klasse W204 (2007 bis 2014): alle Motoren mit Steuerkette, kein festes Wechselintervall. C-Klasse W205 "
        "(2014 bis 2021): C 160, C 180 BlueTEC und C 220 BlueTEC ebenfalls mit Steuerkette.",
        "c-klasse, c klasse, cklasse, w204, w205, c180, c200, c220, c 220, mercedes, benz",
    ),
    _entry(
        "Toyota",
        "Toyota Yaris (ab 2006), RAV4 (ab 2005) sowie Corolla E18 (2013 bis 2018) mit 1.3 und 1.4 D-4D haben "
        "eine Steuerkette, kein festes Wechselintervall; beim Yaris wird sie nach 90.000 km kontrolliert. "
        "Ältere Corolla E12 mit 2.0 D-4D: Zahnriemen, Wechsel alle 105.000 km oder 7 Jahre.",
        "toyota, yaris, corolla, rav4, rav 4, hybrid, d-4d",
    ),
    _entry(
        "Kia",
        "Kia cee'd (ab 2006), Sportage SL (2010 bis 2015) und beim Sportage QL der 1.6 T-GDI und 1.7 CRDi haben "
        "eine Steuerkette, kein festes Wechselintervall. Ausnahme beim älteren cee'd (bis 2013): "
        "2.0 CRDi Zahnriemen alle 160.000 km oder 8 Jahre, 2.0 Benziner alle 135.000 km oder 9 Jahre.",
        "kia, ceed, cee'd, sportage, crdi, gdi, t-gdi",
    ),
    # --- Renault, Dacia, Peugeot ----------------------------------------------
    _entry(
        "Renault Clio",
        "Clio 4 (2012 bis 2019): 1.5 dCi und 1.2 16V mit Zahnriemen, Wechsel alle 150.000 km oder 6 Jahre; "
        "0.9 TCe 90 und 1.2 TCe 120 mit Steuerkette, kein festes Wechselintervall. Für den Clio 5 liegen uns "
        "noch keine geprüften Angaben vor.",
        "clio, renault clio, dci, tce, renault",
    ),
    _entry(
        "Renault Megane",
        "Mégane 4 (ab 2015): 1.5 dCi 90 mit Zahnriemen, Wechsel alle 150.000 km oder 6 Jahre; 1.2, 1.3 und 1.6 TCe "
        "sowie 1.8 Blue dCi mit Steuerkette, kein festes Wechselintervall.",
        "megane, mégane, renault megane, dci, tce, renault",
    ),
    _entry(
        "Renault Captur",
        "Captur der ersten Generation (2013 bis 2019): 1.5 dCi mit Zahnriemen, Wechsel je nach Baujahr alle "
        "140.000 bis 150.000 km oder 6 Jahre; 0.9 TCe und 1.3 TCe mit Steuerkette, kein festes Wechselintervall.",
        "captur, renault captur, dci, tce, renault",
    ),
    _entry(
        "Dacia Sandero",
        "Sandero 2 (2013 bis 2020): 1.5 dCi und 1.2 mit Zahnriemen, Wechsel alle 120.000 km oder 6 Jahre; TCe 90 "
        "und 1.0 SCe mit Steuerkette, kein festes Wechselintervall. Sandero 1 (2008 bis 2012): 1.5 dCi und "
        "1.2 16V alle 120.000 km oder 6 Jahre, 1.6 MPI alle 80.000 km oder 6 Jahre.",
        "sandero, dacia sandero, stepway, dci, tce, sce, dacia",
    ),
    _entry(
        "Dacia Duster",
        "Duster der ersten Generation (2010 bis 2018) mit 1.5 dCi: Zahnriemen, Wechsel alle 160.000 km oder "
        "72 Monate. Für den Duster ab 2018 liegen uns noch keine geprüften Angaben vor.",
        "duster, dacia duster, dci, dacia",
    ),
    _entry(
        "Peugeot 208",
        "208 der ersten Generation (2012 bis 2019): 1.0 und 1.6 BlueHDi 120 mit Zahnriemen, Wechsel alle "
        "165.000 km oder 10 Jahre; 1.6-Benziner mit 115 kW und GTi mit Steuerkette, kein festes Wechselintervall.",
        "208, peugeot 208, bluehdi, hdi, gti, puretech, peugeot",
    ),
    _entry(
        "Peugeot 308",
        "308 der zweiten Generation (2013 bis 2021): 1.2 PureTech/THP und 1.6 BlueHDi mit Zahnriemen, Wechsel alle "
        "165.000 km oder 10 Jahre; 1.5 und 2.0 BlueHDi alle 180.000 km oder 10 Jahre; 1.6 THP 125 und 163 mit "
        "Steuerkette. 308 der ersten Generation (2007 bis 2014): 1.6 und 2.0 HDi mit Zahnriemen, alle 180.000 km oder "
        "10 Jahre; 1.6 16V mit Steuerkette.",
        "308, peugeot 308, sw, bluehdi, hdi, puretech, thp, peugeot",
    ),
]
