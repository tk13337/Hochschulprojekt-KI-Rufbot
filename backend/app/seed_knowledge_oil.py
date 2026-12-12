"""Motoröl-Füllmengen gängiger Modelle für die Wissensbasis (Fragen wie „Ich habe einen 3er BMW und will
einen Ölwechsel – wie viel Liter Öl braucht mein Motor?“).

Wie die Reifengrößen sind diese Angaben **nicht erfunden**. Sie wurden im Dezember 2026 aus den
Ölwechsel-Tabellen von repareo.de abgelesen (je Modell eine Seite, z. B. repareo.de/oelwechsel-bmw-3er/;
die Seite nennt als Grundlage die Herstellerdaten). Aufgenommen sind die 10 Marken mit den meisten
Neuzulassungen in Europa (Januar bis Oktober 2026 laut ACEA-Zahlen, berichtet von Il Sole 24 Ore):
VW, Škoda, Toyota, Renault, BMW, Mercedes-Benz, Peugeot, Audi, Dacia und Kia.

Regeln bei der Übernahme:
* Nur Werte, die wörtlich auf der Seite stehen. Offensichtliche Fehler (z. B. „0 Liter“) und Werte, die sich
  zwischen zwei Seiten für denselben Motor widersprachen, sind weggelassen.
* Für die neuesten Generationen hat die Quelle oft noch keine Werte. Das sagt der Eintrag dann offen.
  Einzige Ausnahme ist der aktuelle BMW 3er (G20): Dort nennen Teilehändler 5,2 bis 5,5 Liter; der Eintrag
  gibt deshalb nur diese Spanne an.
* Die Quelle sagt nicht, ob der Ölfilter eingerechnet ist. Die Einträge nennen die Mengen deshalb als
  Richtwerte und verweisen auf die Herstellerangabe.
"""

from app.models.enums import KnowledgeCategory

K = KnowledgeCategory


def kw(kilowatt: int) -> str:
    """Leistung so, wie Kunden sie nennen: „110 kW/150 PS“."""
    return f"{kilowatt} kW/{round(kilowatt * 1.35962)} PS"


HINWEIS = (
    " Das sind Richtwerte für den Ölwechsel; die genaue Menge hängt von Motor, Baujahr und Ausstattung ab. "
    "Verbindlich sind die Herstellerangaben für Ihr Fahrzeug. Beim Ölwechsel füllen wir nach Herstellervorgabe "
    "auf und prüfen den Ölstand. Der Ölwechsel kostet inklusive Ölfilter ab 79 Euro, je nach Motor und Ölmenge."
)

COMMON_KEYWORDS = "öl, motoröl, ölmenge, füllmenge, liter, wie viel öl, motor, ölwechsel menge"


def _entry(model: str, text: str, keywords: str) -> tuple[KnowledgeCategory, str, str, str]:
    return (K.FAQ, f"Ölmenge {model}", text + HINWEIS, f"{keywords}, {COMMON_KEYWORDS}")


KNOWLEDGE_OIL: list[tuple[KnowledgeCategory, str, str, str]] = [
    (
        K.FAQ,
        "Motoröl: benötigte Menge",
        "Die meisten Pkw-Motoren brauchen beim Ölwechsel zwischen etwa 3,5 und 6 Litern Motoröl, große Diesel- "
        "und Sechszylindermotoren auch mehr. Die genaue Menge und die passende Ölfreigabe stehen in der "
        "Betriebsanleitung. Für viele gängige Modelle können wir Ihnen die übliche Menge nennen, wenn Sie uns "
        "Modell und Motor sagen, zum Beispiel „Golf 7, 2.0 TDI“." + HINWEIS,
        f"betriebsanleitung, freigabe, welches öl, ölsorte, {COMMON_KEYWORDS}",
    ),
    # --- Volkswagen -----------------------------------------------------------
    _entry(
        "VW Golf",
        f"Golf 8 (ab 2019): 1.0 TSI ({kw(66)}) 4,0 Liter, 1.5 TSI und eTSI ({kw(96)} oder {kw(110)}) 4,3 Liter, "
        f"2.0 TDI ({kw(85)} bis {kw(110)}) 5,5 Liter. Golf 7 (2012 bis 2020): 1.4 TSI ({kw(90)}) 4,0 Liter, "
        f"1.6 TDI ({kw(81)}) 4,7 Liter, 2.0 TDI ({kw(81)} bis {kw(110)}) und GTD 4,7 Liter. Golf 6 (2008 bis "
        f"2013): 1.4 TSI ({kw(90)}) 3,6 Liter, 1.6 TDI ({kw(77)}) 4,3 Liter, 2.0 TDI ({kw(103)}) 4,3 Liter.",
        "golf, vw golf, golf 6, golf 7, golf 8, golf vi, golf vii, golf viii, tsi, tdi, gtd, volkswagen, vw",
    ),
    _entry(
        "VW Polo",
        f"Polo AW (ab 2017): 1.0 MPI ({kw(59)}) 3,75 Liter, 1.0 TSI ({kw(70)}) 4,0 Liter, 1.6 TDI ({kw(70)}) "
        f"4,7 Liter, GTI ({kw(147)}) 5,7 Liter. Polo 6R (2009 bis 2017): 1.2 TSI 3,9 bis 4,0 Liter, 1.4 TDI "
        f"({kw(77)}) je nach Motorkennbuchstabe 3,3 oder 4,1 Liter.",
        "polo, vw polo, polo aw, polo 6r, tsi, tdi, gti, volkswagen, vw",
    ),
    _entry(
        "VW Passat",
        f"Passat B8 (ab 2014): 1.4 TSI ({kw(110)}) 4,0 Liter, 1.5 TSI ({kw(110)}) 4,3 Liter, 2.0 TDI ({kw(110)}) "
        f"4,7 Liter, 2.0 TSI ({kw(206)}) 5,7 Liter. Passat B7 (2010 bis 2014): 1.6 TDI und 2.0 TDI je 4,3 Liter.",
        "passat, vw passat, b7, b8, variant, tsi, tdi, volkswagen, vw",
    ),
    _entry(
        "VW Tiguan",
        f"Tiguan 2 (ab 2016, auch Allspace): 1.4 TSI ({kw(110)}) 4,0 Liter, 2.0 TSI ({kw(132)} oder {kw(162)}) "
        f"5,7 Liter, 2.0 TDI ({kw(140)}) 4,7 Liter, 2.0 TDI ({kw(176)}) 4,9 Liter. Tiguan 1 (2007 bis 2016): "
        f"2.0 TDI ({kw(120)}) 4,0 Liter.",
        "tiguan, vw tiguan, allspace, tsi, tdi, volkswagen, vw",
    ),
    _entry(
        "VW T-Roc",
        f"T-Roc (ab 2017): 1.0 TSI ({kw(85)}) 4,0 Liter, 1.5 TSI ({kw(110)}) 4,3 Liter, 2.0 TDI ({kw(110)}) 4,7 Liter.",
        "t-roc, troc, t roc, vw t-roc, tsi, tdi, volkswagen, vw",
    ),
    _entry(
        "VW T-Cross",
        f"T-Cross (ab 2018): 1.0 TSI ({kw(70)}) 4,0 Liter, 1.5 TSI ({kw(110)}) 4,3 Liter, 1.6 TDI ({kw(70)}) "
        "4,7 Liter.",
        "t-cross, tcross, t cross, vw t-cross, tsi, tdi, volkswagen, vw",
    ),
    # --- Škoda ----------------------------------------------------------------
    _entry(
        "Skoda Octavia",
        f"Octavia 3 (2012 bis 2020): 1.2 TSI ({kw(63)}) 4,0 Liter, 1.5 TSI ({kw(110)}) 4,3 Liter, 1.6 TDI "
        f"({kw(66)}) 4,6 Liter, 2.0 TDI ({kw(105)}) 4,6 Liter. Octavia 2 (2004 bis 2013): 1.9 TDI ({kw(77)}) je "
        f"nach Motorkennbuchstabe 3,8 oder 4,3 Liter, RS 2.0 ({kw(147)}) 4,6 Liter. Für die Octavia 4 (ab 2020) "
        "liegen uns noch keine geprüften Werte vor.",
        "octavia, skoda octavia, škoda, skoda, combi, rs, tsi, tdi",
    ),
    _entry(
        "Skoda Fabia",
        f"Fabia 3 (2014 bis 2021): 1.0 ({kw(44)}) 3,4 Liter, 1.2 TSI ({kw(66)} oder {kw(81)}) 4,0 Liter, 1.4 TDI "
        f"({kw(77)}) 4,1 Liter. Fabia 2 (2007 bis 2014): 1.2 TSI ({kw(63)}) 3,6 Liter, 1.4 TDI ({kw(59)}) "
        f"4,4 Liter, 1.6 TDI ({kw(77)}) 4,3 Liter.",
        "fabia, skoda fabia, škoda, skoda, combi, tsi, tdi",
    ),
    _entry(
        "Skoda Kamiq",
        f"Kamiq (ab 2019): 1.5 TSI ({kw(110)}) 4,3 Liter, 1.6 TDI 4,7 Liter. Für den 1.0 TSI widersprechen sich "
        "unsere Quellen; die Menge prüfen wir beim Termin.",
        "kamiq, skoda kamiq, škoda, skoda, tsi, tdi",
    ),
    _entry(
        "Skoda Karoq",
        f"Karoq (ab 2017): 1.0 TSI ({kw(85)}) 4,0 Liter, 1.5 TSI ({kw(110)}) 4,3 Liter, 1.6 TDI ({kw(85)}) "
        f"4,6 Liter, 2.0 TDI 4x4 ({kw(110)}) 4,7 Liter.",
        "karoq, skoda karoq, škoda, skoda, 4x4, tsi, tdi",
    ),
    _entry(
        "Skoda Kodiaq",
        f"Kodiaq (ab 2016): 1.4 TSI je nach Leistung ({kw(92)} oder {kw(110)}) 4,0 bis 4,5 Liter, 2.0 TDI "
        f"({kw(110)} oder {kw(140)}) 4,7 Liter.",
        "kodiaq, skoda kodiaq, škoda, skoda, 4x4, tsi, tdi",
    ),
    _entry(
        "Skoda Superb",
        f"Superb 3 (ab 2015): 1.4 TSI ({kw(92)} oder {kw(110)}) 4,5 Liter, 2.0 TSI ({kw(162)}) 5,7 Liter, 2.0 TDI "
        f"({kw(110)} oder {kw(140)}) 4,7 Liter. Superb 2 (2008 bis 2015): 1.8 TSI ({kw(118)}) 4,6 Liter, 2.0 TDI "
        f"({kw(103)}) 3,8 bis 4,0 Liter, 2.0 TDI ({kw(125)}) 4,3 Liter.",
        "superb, skoda superb, škoda, skoda, combi, tsi, tdi",
    ),
    # --- Toyota ---------------------------------------------------------------
    _entry(
        "Toyota Yaris",
        f"Yaris 3 (2011 bis 2020): 1.5 ({kw(82)}) 3,6 Liter, 1.5 Hybrid 3,7 Liter, 1.4 D-4D ({kw(66)}) 3,9 Liter. "
        f"Yaris 2 (2006 bis 2011): 1.33 ({kw(73)}) 3,4 Liter, 1.4 D-4D 4,3 Liter. Für den Yaris 4 und den "
        "Yaris Cross (ab 2020) liegen uns noch keine geprüften Werte vor.",
        "yaris, toyota yaris, yaris hybrid, hybrid, d-4d, toyota",
    ),
    _entry(
        "Toyota Corolla",
        f"Corolla E18 (2013 bis 2018): 1.3 ({kw(73)}) 3,4 Liter, 1.6 ({kw(97)}) 4,2 Liter, 1.4 D-4D ({kw(66)}) "
        "3,9 Liter. Für die Corolla ab 2019 (auch Hybrid) liegen uns noch keine geprüften Werte vor.",
        "corolla, toyota corolla, auris, d-4d, toyota",
    ),
    _entry(
        "Toyota C-HR",
        f"C-HR der ersten Generation (2016 bis 2023): 1.2 Turbo ({kw(85)}) 4,0 Liter, 1.8 Hybrid 4,2 Liter. Für "
        "den neuen C-HR liegen uns noch keine geprüften Werte vor.",
        "c-hr, chr, c hr, toyota c-hr, hybrid, toyota",
    ),
    _entry(
        "Toyota RAV4",
        "RAV4 der fünften Generation (ab 2018), 2.5 Hybrid: Füllmenge 5,4 Liter, beim Ölwechsel werden etwa "
        f"4,5 Liter gewechselt. RAV4 der vierten Generation (2012 bis 2018): 2.0 ({kw(112)}) 4,2 Liter, 2.5 Hybrid "
        f"4,4 Liter, 2.2 D-4D ({kw(130)}) 5,9 Liter.",
        "rav4, rav 4, toyota rav4, hybrid, d-4d, toyota",
    ),
    # --- Renault --------------------------------------------------------------
    _entry(
        "Renault Clio",
        f"Clio 4 (2012 bis 2019): 0.9 TCe 90 ({kw(66)}) 4,1 bis 4,2 Liter, 1.2 TCe 120 ({kw(88)}) 4,8 Liter, "
        f"1.5 dCi 90 ({kw(66)}) 4,8 Liter. Clio 3 (2005 bis 2012): 1.2 16V ({kw(55)}) 4,0 Liter, 1.5 dCi "
        f"({kw(78)}) 4,5 Liter. Für den Clio 5 (ab 2019) liegen uns noch keine geprüften Werte vor.",
        "clio, renault clio, grandtour, tce, dci, renault",
    ),
    _entry(
        "Renault Captur",
        f"Captur der ersten Generation (2013 bis 2019): 0.9 TCe 90 4,2 Liter, 1.2 TCe 120 4,6 Liter, 1.3 TCe 130 "
        f"({kw(96)}) 5,5 Liter, 1.5 dCi 90 4,8 Liter. Für den Captur 2 (ab 2020) liegen uns noch keine geprüften "
        "Werte vor.",
        "captur, renault captur, tce, dci, renault",
    ),
    _entry(
        "Renault Megane",
        f"Mégane 4 (ab 2015): 1.3 TCe ({kw(117)}) 5,5 Liter, 1.6 TCe 165 4,3 Liter, 1.5 dCi 110 ({kw(81)}) "
        f"4,8 Liter, 1.5 Blue dCi 115 ({kw(85)}) 5,7 Liter. Mégane 3 (2008 bis 2016): 1.5 dCi ({kw(66)}) "
        f"4,5 Liter, 1.9 dCi ({kw(96)}) 5,1 Liter.",
        "megane, mégane, renault megane, grandtour, tce, dci, renault",
    ),
    # --- BMW ------------------------------------------------------------------
    _entry(
        "BMW 1er",
        f"1er F20/F21 (2011 bis 2019): 116i und 118i mit 1,5-Liter-Dreizylinder 4,25 Liter, 116i mit 1,6 Liter "
        f"({kw(100)}) 4,2 Liter, 116d mit 1,5 Liter 4,4 Liter, 116d mit 2,0 Liter 5,2 Liter, 118d ({kw(110)}) "
        "5,0 Liter. Für den 1er F40 (ab 2019) liegen uns noch keine geprüften Werte vor.",
        "1er, 1er bmw, bmw 1er, einser, f20, f21, f40, 116i, 118i, 116d, 118d, bmw",
    ),
    _entry(
        "BMW 3er",
        "3er G20/G21 (ab 2019): Für die Vierzylinder nennen Teilehändler 5,25 Liter beim 320i und 5,2 bis "
        "5,5 Liter beim 320d; einen geprüften Einzelwert haben wir für diese Baureihe noch nicht. 3er F30/F31 "
        f"(2011 bis 2019): 320i ({kw(120)}) 5,0 Liter, 320d ({kw(120)} oder {kw(135)}) 5,2 Liter, 320d "
        f"({kw(140)}) 5,0 Liter, 340i 6,5 Liter. 3er E90/E91 (2005 bis 2012): 316i, 318i und 320i 4,25 Liter, "
        f"320d ({kw(120)}) 5,5 Liter, 335i 6,5 Liter.",
        "3er, 3er bmw, bmw 3er, dreier, g20, g21, f30, f31, e90, e91, touring, 318i, 320i, 320d, 318d, 330i, "
        "330d, 340i, bmw",
    ),
    _entry(
        "BMW 5er",
        f"5er G30/G31 (ab 2017): 520d ({kw(120)} oder {kw(140)}) 5,0 Liter, 530i ({kw(185)}) 5,25 Liter, 530d "
        f"({kw(195)}) 6,5 Liter. 5er F10/F11 (2009 bis 2017): 518d und 520d xDrive 5,0 Liter, 525d "
        f"({kw(160)}) 5,2 Liter, 530d ({kw(180)}) 7,0 Liter.",
        "5er, 5er bmw, bmw 5er, fünfer, g30, g31, f10, f11, touring, 520d, 530d, 530i, bmw",
    ),
    _entry(
        "BMW X1",
        f"X1 F48 (2015 bis 2022): sDrive18i ({kw(103)}) 4,25 Liter, sDrive18d ({kw(110)}) 5,0 Liter, xDrive20i "
        f"und xDrive25i 5,25 Liter. X1 E84 (2009 bis 2015): sDrive16d, xDrive20d und xDrive23d 5,2 Liter, "
        "xDrive25i 6,5 Liter.",
        "x1, bmw x1, f48, e84, sdrive, xdrive, 18i, 18d, 20d, bmw",
    ),
    _entry(
        "BMW X3",
        "X3 G01 (2017 bis 2024): sDrive18d und xDrive20d 5,0 Liter, xDrive30d und M40i 6,5 Liter. X3 F25 "
        f"(2010 bis 2017): xDrive20d ({kw(135)}) 5,2 Liter, xDrive28i und xDrive30d 6,5 Liter.",
        "x3, bmw x3, g01, f25, sdrive, xdrive, 20d, 30d, bmw",
    ),
    # --- Mercedes-Benz --------------------------------------------------------
    _entry(
        "Mercedes A-Klasse",
        f"A-Klasse W177 (ab 2018): A 180 und A 200 5,1 Liter, A 200 d ({kw(110)}) 6,0 Liter, A 250 5,5 Liter. "
        f"A-Klasse W176 (2012 bis 2018): A 180 ({kw(90)}) 5,8 Liter, A 180 CDI ({kw(80)}) 4,5 Liter, A 200 CDI "
        f"({kw(100)}) 6,5 Liter, A 250 5,6 Liter.",
        "a-klasse, a klasse, aklasse, w177, w176, a180, a200, a250, a 180, a 200, mercedes, benz",
    ),
    _entry(
        "Mercedes C-Klasse",
        "C-Klasse W205 (2014 bis 2021): C 200 d und C 250 BlueTEC 6,0 Liter, C 250 6,5 Liter, C 200 mit EQ Boost "
        "6,6 Liter. C-Klasse W204 (2007 bis 2014): C 200 Kompressor 5,5 Liter, C 180 CDI, C 200 CDI und "
        "C 220 CDI 6,5 Liter. Für die C-Klasse W206 (ab 2021) liegen uns noch keine geprüften Werte vor.",
        "c-klasse, c klasse, cklasse, w205, w204, w206, c180, c200, c220, c250, c 200, c 220, mercedes, benz",
    ),
    _entry(
        "Mercedes E-Klasse",
        f"E-Klasse W213/S213 (2016 bis 2023): E 200 ({kw(135)}) 7,0 Liter, E 200 d 6,0 Liter, E 350 d 9,0 Liter. "
        "Für ältere und neuere Baureihen nennen wir die Menge nach Blick in die "
        "Fahrzeugdaten.",
        "e-klasse, e klasse, eklasse, w213, s213, e200, e220, e350, e 200, e 220, mercedes, benz",
    ),
    _entry(
        "Mercedes GLC",
        f"GLC X253/C253 (2015 bis 2022): GLC 220 d ({kw(125)}) 6,0 Liter, GLC 250, GLC 300 und GLC 350 e "
        f"6,5 Liter, GLC 350 d ({kw(190)}) 8,0 Liter.",
        "glc, mercedes glc, x253, c253, glc 220, glc220, glc 300, 4matic, mercedes, benz",
    ),
    # --- Peugeot --------------------------------------------------------------
    _entry(
        "Peugeot 208",
        f"208 der ersten Generation (2012 bis 2019): 1.2 ({kw(60)}) 3,25 Liter, 1.6 HDi ({kw(68)}) 3,75 Liter, "
        f"1.6 Benziner ({kw(88)}) 4,25 Liter. Für den 208 der zweiten Generation (ab 2019) liegen uns noch keine "
        "geprüften Werte vor.",
        "208, peugeot 208, puretech, vti, hdi, bluehdi, peugeot",
    ),
    _entry(
        "Peugeot 2008",
        f"2008 der ersten Generation (2013 bis 2019): 1.2 VTi 82 ({kw(60)}) 3,25 Liter, 1.6 HDi und BlueHDi "
        "3,75 Liter. Für den 2008 der zweiten Generation (ab 2019) liegen uns noch keine geprüften Werte vor.",
        "2008, peugeot 2008, puretech, vti, hdi, bluehdi, peugeot",
    ),
    _entry(
        "Peugeot 308",
        f"308 der zweiten Generation (2013 bis 2021): 1.6 BlueHDi 3,75 Liter, 1.5 BlueHDi 130 ({kw(96)}) 4,0 Liter, "
        f"1.6 THP 4,25 Liter. 308 der ersten Generation (2007 bis 2014): 1.6 HDi 3,75 Liter, 1.6 16V ({kw(103)}) "
        f"4,25 Liter, 2.0 HDi ({kw(110)}) 5,5 Liter.",
        "308, peugeot 308, sw, thp, hdi, bluehdi, peugeot",
    ),
    _entry(
        "Peugeot 3008",
        f"3008 SUV (ab 2016): 1.2 PureTech ({kw(96)}) 3,5 Liter, 1.6 BlueHDi 115 3,75 Liter, 1.6 THP 165 4,25 Liter, "
        f"2.0 BlueHDi 150 6,0 Liter. 3008 der ersten Generation (2009 bis 2016): 1.6 HDi 115 3,75 Liter, 1.6 VTi "
        "4,25 Liter, 2.0 HDi Hybrid4 5,0 Liter.",
        "3008, peugeot 3008, puretech, thp, hdi, bluehdi, hybrid4, peugeot",
    ),
    # --- Audi -----------------------------------------------------------------
    _entry(
        "Audi A3",
        f"A3 8V (2012 bis 2020): 1.2 TFSI und 1.4 TFSI 4,0 Liter, 2.0 TDI und 30 TDI 4,7 Liter. A3 8P (2003 bis "
        f"2013): 1.6 TDI ({kw(66)}) 4,3 Liter, 2.0 FSI und 2.0 TFSI 4,6 Liter. Für den A3 8Y (ab 2020) liegen uns "
        "noch keine geprüften Werte vor.",
        "a3, audi a3, 8v, 8p, 8y, sportback, tfsi, tdi, audi",
    ),
    _entry(
        "Audi A4",
        f"A4 B9 (ab 2015): 2.0 TDI und 30 TDI 4,7 Liter, 40 TFSI und 45 TFSI 5,2 Liter. A4 B8 (2007 bis 2015): "
        f"2.0 TDI ({kw(120)}) 5,0 Liter, 2.0 TFSI 4,6 bis 4,7 Liter, 2.7 TDI 6,9 Liter.",
        "a4, audi a4, b8, b9, avant, tfsi, tdi, audi",
    ),
    _entry(
        "Audi A6",
        "A6 C8 (ab 2018): 35 TDI und 40 TDI 5,5 Liter, 45 TDI 6,1 Liter, 45 TFSI 5,2 Liter. A6 C7 (2011 bis 2018): "
        f"2.0 TDI ({kw(110)}) 4,7 Liter, 3.0 TDI je nach Motor 6,1 bis 6,4 Liter, 3.0 TFSI 6,8 Liter.",
        "a6, audi a6, c7, c8, avant, tfsi, tdi, audi",
    ),
    _entry(
        "Audi Q3",
        f"Q3 8U (2011 bis 2018): 1.4 TFSI ({kw(110)}) 4,0 Liter, 2.0 TFSI quattro 4,6 Liter, 2.0 TDI 4,3 bis "
        "4,7 Liter je nach Leistung. Für den Q3 F3 (ab 2018) liegen uns noch keine geprüften Werte vor.",
        "q3, audi q3, 8u, f3, quattro, tfsi, tdi, audi",
    ),
    _entry(
        "Audi Q5",
        "Q5 FY (ab 2017): 2.0 TDI 4,7 Liter, 2.0 TFSI quattro 5,2 Liter. Q5 8R (2008 bis 2017): 2.0 TDI quattro "
        "5,0 Liter, 3.0 TDI quattro 6,9 Liter.",
        "q5, audi q5, fy, 8r, quattro, tfsi, tdi, audi",
    ),
    # --- Dacia ----------------------------------------------------------------
    _entry(
        "Dacia Sandero",
        f"Sandero 2 (2013 bis 2020): TCe 90 ({kw(66)}) 4,1 Liter, 1.2 ({kw(54)}) 4,0 Liter, 1.5 dCi ({kw(66)}) "
        f"4,4 Liter. Sandero 1 (2008 bis 2012): 1.5 dCi 4,4 Liter, 1.6 MPI ({kw(62)}) 3,3 Liter. Für den "
        "Sandero 3 (ab 2020) liegen uns noch keine geprüften Werte vor.",
        "sandero, dacia sandero, stepway, tce, dci, dacia",
    ),
    _entry(
        "Dacia Duster",
        f"Duster 2 (ab 2017): 1.6 SCe 115 ({kw(84)}) 4,3 Liter, 1.3 TCe 150 ({kw(110)}) 5,5 Liter, 1.5 dCi 110 "
        f"4x4 ({kw(80)}) 5,4 Liter. Duster 1 (2010 bis 2018): 1.6 16V ({kw(77)}) 4,8 Liter, 1.2 TCe 125 4x4 "
        "4,7 Liter, 1.5 dCi 4,5 bis 5,4 Liter je nach Motor.",
        "duster, dacia duster, 4x4, sce, tce, dci, dacia",
    ),
    # --- Kia ------------------------------------------------------------------
    _entry(
        "Kia Picanto",
        f"Picanto TA (2011 bis 2017): 1.0 ({kw(51)}) 2,9 Liter, 1.2 ({kw(63)}) 3,5 Liter. Für den Picanto ab "
        "2017 liegen uns noch keine geprüften Werte vor.",
        "picanto, kia picanto, kia",
    ),
    _entry(
        "Kia Ceed",
        f"cee'd JD (2012 bis 2018): 1.4 CVVT ({kw(73)}) 3,6 Liter, 1.0 T-GDI ({kw(88)}) 3,6 Liter, 1.4 CRDi und "
        f"1.6 CRDi 5,3 Liter. cee'd ED (2006 bis 2012): 1.4 und 1.6 CVVT 3,3 Liter, 1.6 CRDi 5,3 Liter, 2.0 CRDi "
        "5,9 Liter. Für den Ceed ab 2018 liegen uns noch keine geprüften Werte vor.",
        "ceed, cee'd, kia ceed, proceed, sportswagon, crdi, t-gdi, kia",
    ),
    _entry(
        "Kia Sportage",
        f"Sportage QL (2015 bis 2021): 1.6 GDI ({kw(97)}) 3,85 Liter, 1.6 T-GDI ({kw(130)}) 4,8 Liter, 2.0 CRDi "
        f"({kw(100)}) 7,6 Liter. Sportage SL (2010 bis 2015): 2.0 CVVT je nach Ausführung 4,1 oder 5,8 Liter. "
        "Für den Sportage ab 2021 liegen uns noch keine geprüften Werte vor.",
        "sportage, kia sportage, ql, sl, gdi, t-gdi, crdi, kia",
    ),
    _entry(
        "Kia Niro",
        f"Niro Hybrid der ersten Generation (ab 2016), 1.6 GDI Hybrid ({kw(77)} Verbrennungsmotor): 3,8 Liter "
        "inklusive Ölfilter.",
        "niro, kia niro, hybrid, gdi, kia",
    ),
]
