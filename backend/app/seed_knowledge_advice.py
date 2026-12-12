"""Ratgeber-Einträge für die Wissensbasis: Warnleuchten, HU-Fristen, Reifenprofil und Winterreifen,
Herstellergarantie in der freien Werkstatt, Unfallschaden mit Versicherung und Wartungsintervalle je Marke.

Wie Reifengrößen und Ölmengen sind diese Angaben **nicht erfunden**. Sie wurden im Dezember 2026 recherchiert:

* Rechtliches und Verhaltenstipps aus den Ratgeberseiten des ADAC (adac.de): Kontrollleuchten, Motorkontroll-
  leuchte, HU überzogen, Winterreifenpflicht, Reifenalter, freie Werkstatt oder Vertragswerkstatt,
  Ansprüche nach einem Verkehrsunfall, Was tun nach einem Unfall, Nutzungsausfallentschädigung.
* Wartungsintervalle aus den Inspektionsseiten von repareo.de, je Marke an einem verbreiteten Modell abgelesen
  (z. B. repareo.de/inspektion-bmw-3er/). Die Seiten widersprechen sich teilweise; die Einträge nennen deshalb
  nur das übliche Muster und verweisen auf Serviceanzeige und Serviceheft.

Zur Kaskoversicherung fand sich keine belastbare Quelle zu Fristen oder Werkstattbindung. Der Unfall-Eintrag
nennt dazu deshalb keine Zahlen, sondern verweist auf den eigenen Versicherungsvertrag.
"""

from app.models.enums import KnowledgeCategory

K = KnowledgeCategory

KNOWLEDGE_ADVICE: list[tuple[KnowledgeCategory, str, str, str]] = [
    (
        K.FAQ,
        "Warnleuchten im Cockpit: Was tun?",
        "Die Farbe zeigt, wie dringend es ist. Eine rote Warnleuchte bedeutet Gefahr: Halten Sie an einer sicheren "
        "Stelle an und stellen Sie den Motor ab. Das gilt besonders für den Öldruck (Ölkanne), die Motortemperatur "
        "(Thermometer) und die Batterie; bei Öldruck oder Überhitzung bitte nicht weiterfahren, sondern den "
        "Pannendienst rufen. Eine gelbe Leuchte weist auf einen Mangel hin, den Sie zeitnah prüfen lassen sollten, "
        "zum Beispiel den Reifendruck. Die gelbe Motorkontrollleuchte leuchtet beim Starten kurz auf, das ist normal. "
        "Bleibt sie an, liegt meist ein Problem mit der Abgasreinigung vor: Fahren Sie vorsichtig und bald in die "
        "Werkstatt. Blinkt sie, ist ein schwerer Defekt erkannt: Fahren Sie nur noch so weit wie unbedingt nötig. "
        "Die genaue Bedeutung der Symbole steht in der Betriebsanleitung. Ob Sie weiterfahren können, kann unser "
        "Assistent am Telefon nicht beurteilen; gern vereinbaren wir einen Termin oder rufen Sie zurück.",
        "warnleuchte, warnleuchten, kontrollleuchte, kontrollleuchten, lampe, leuchtet, blinkt, motorkontrollleuchte, "
        "motorleuchte, öldruck, ölkanne, temperatur, überhitzt, cockpit, armaturenbrett, symbol, rot, gelb, "
        "weiterfahren, fehlermeldung",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Hauptuntersuchung: Wann ist sie fällig?",
        "Ein neues Auto muss nach drei Jahren zur ersten Hauptuntersuchung, danach alle zwei Jahre. Der Termin steht "
        "auf der HU-Plakette und im Fahrzeugschein; die HU muss spätestens in dem Monat "
        "gemacht werden, der auf der Plakette steht. Ist sie mehr als zwei Monate überzogen, droht ein Bußgeld "
        "(15 Euro, ab vier Monaten 25 Euro, über acht Monate 60 Euro und ein Punkt), und die Prüfstelle muss eine "
        "erweiterte Untersuchung mit etwa 20 Prozent Aufpreis machen. Die nächste HU ist dann zwei Jahre nach dem "
        "tatsächlichen Prüftermin fällig. Bei uns nimmt dienstags und donnerstags ein Prüfingenieur die HU ab.",
        "tüv, hu, hauptuntersuchung, fällig, wann, frist, plakette, abgelaufen, überzogen, bußgeld, neuwagen, "
        "zwei jahre, drei jahre, muss, wie oft",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Reifenwechsel: Profil, Reifenalter und Winterreifenpflicht",
        "Gesetzlich vorgeschrieben sind mindestens 1,6 Millimeter Profiltiefe. Der ADAC empfiehlt bei Winterreifen "
        "mindestens 4 Millimeter. In Deutschland gilt eine situative Winterreifenpflicht: Bei Glatteis, Schnee, "
        "Schneematsch oder Reifglätte müssen an allen Rädern Winterreifen mit Alpine-Symbol (Bergpiktogramm mit "
        "Schneeflocke) montiert sein; reine M+S-Reifen reichen nicht mehr. Wer ohne fährt, riskiert 60 Euro "
        "Bußgeld und einen Punkt. Die Faustregel „von O bis O“ (Oktober bis Ostern) ist eine Empfehlung, kein "
        "Gesetz. Das Alter steht in der DOT-Nummer auf der Reifenflanke: 1024 heißt Kalenderwoche 10 im Jahr "
        "2024. Eine gesetzliche Altersgrenze gibt es nicht; der ADAC rät, Winterreifen nach spätestens sechs "
        "Jahren zu ersetzen. Beim Reifenwechsel prüfen wir Profil und Alter gern für Sie.",
        "profil, profiltiefe, mindestprofil, 1,6, millimeter, winterreifen, winterreifenpflicht, sommerreifen, "
        "allwetterreifen, ganzjahresreifen, alpine, schneeflocke, m+s, o bis o, reifenalter, dot, alt, wie alt",
    ),
    (
        K.FAQ,
        "Herstellergarantie bei freier Werkstatt",
        "Ja, Sie können Ihr Auto auch während der Garantiezeit bei uns warten lassen. Nach einer EU-weiten Regelung "
        "muss der Hersteller akzeptieren, dass Inspektionen oder Unfallreparaturen in einer freien Werkstatt gemacht "
        "werden, solange nach Herstellervorgaben gearbeitet wird. Wir arbeiten nach den Vorgaben Ihres Herstellers "
        "und stempeln das Serviceheft. Zwei Einschränkungen: Eine Reparatur, die unter die Garantie fällt und damit "
        "für Sie kostenlos ist, macht die Vertragswerkstatt Ihrer Marke. Und Kulanz nach Ablauf der Garantie ist "
        "eine freiwillige Leistung des Herstellers; manche Hersteller gewähren sie nur, wenn das Auto lückenlos in "
        "Vertragswerkstätten gewartet wurde.",
        "garantie, herstellergarantie, garantiezeit, neuwagengarantie, freie werkstatt, vertragswerkstatt, "
        "markenwerkstatt, verliere, verlieren, erhalten, bleibt, kulanz, scheckheft, serviceheft, stempel, "
        "neuwagen",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Unfallschaden: Versicherung und Ihre Rechte",
        "Hat der Unfallgegner Schuld, zahlt seine Kfz-Haftpflichtversicherung. Sie dürfen dann die Werkstatt frei "
        "wählen und müssen nicht die billigste nehmen; auch den Gutachter wählen Sie selbst, seine Kosten trägt in "
        "der Regel die gegnerische Versicherung. Bei kleinen Schäden bis etwa 1.000 Euro reichen meist ein "
        "Kostenvoranschlag und Fotos. Für die Zeit der Reparatur steht Ihnen ein Mietwagen oder stattdessen eine "
        "Nutzungsausfallentschädigung zu. Bei einem selbst verschuldeten Schaden zahlt nur eine Kaskoversicherung; "
        "Selbstbeteiligung und mögliche Vorgaben zur Werkstatt stehen in Ihrem Vertrag, fragen Sie dort bitte "
        "vorher nach. Wir erstellen den Kostenvoranschlag kostenlos, vermitteln auf Wunsch einen Sachverständigen "
        "und unterstützen Sie bei der Abwicklung. Eine Rechtsberatung können wir nicht geben.",
        "unfall, unfallschaden, versicherung, haftpflicht, kasko, vollkasko, teilkasko, gegner, unfallgegner, "
        "schuld, gutachter, sachverständiger, gutachten, werkstattwahl, freie wahl, mietwagen, nutzungsausfall, "
        "selbstbeteiligung, schadensregulierung, wer zahlt",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Inspektion: Wann ist sie fällig?",
        "Das hängt vom Hersteller und vom Wartungsmodell ab. Bei festen Intervallen ist die Inspektion meist "
        "jährlich oder nach einer bestimmten Kilometerzahl fällig, je nachdem, was zuerst eintritt. Viele neuere "
        "Autos haben flexible Intervalle: Die Serviceanzeige im Cockpit meldet, wann es so weit ist, meist "
        "spätestens nach zwei Jahren. Den genauen Plan finden Sie im Serviceheft. Wenn Sie uns Ihre Marke nennen, "
        "sagen wir Ihnen das übliche Intervall.",
        "inspektion, wartung, service, fällig, wann, intervall, wartungsintervall, serviceintervall, serviceanzeige, "
        "kilometer, jährlich, longlife, muss, wie oft, oft",
    ),
]

INTERVAL_HINWEIS = (
    " Maßgeblich sind die Serviceanzeige im Cockpit und das Serviceheft Ihres Fahrzeugs; es gilt, was zuerst "
    "eintritt. Wir warten nach Herstellervorgaben, die Herstellergarantie bleibt erhalten."
)
INTERVAL_KEYWORDS = (
    "inspektion, wartung, service, intervall, wartungsintervall, fällig, serviceanzeige, muss, wie oft, oft"
)


def _interval(brand: str, text: str, keywords: str) -> tuple[KnowledgeCategory, str, str, str]:
    return (K.FAQ, f"Wartungsintervall {brand}", text + INTERVAL_HINWEIS, f"{keywords}, {INTERVAL_KEYWORDS}")


KNOWLEDGE_ADVICE += [
    _interval(
        "VW",
        "VW bietet zwei Modelle: Mit festem Intervall ist der Service alle 15.000 km oder 12 Monate fällig, mit "
        "flexiblem Longlife-Service nach Serviceanzeige, spätestens nach 30.000 km oder 24 Monaten.",
        "vw, volkswagen, golf, polo, passat, tiguan, t-roc, t-cross, longlife",
    ),
    _interval(
        "Skoda",
        "Škoda bietet zwei Modelle: Mit festem Intervall ist die Inspektion alle 15.000 km oder 12 Monate fällig, "
        "mit flexiblem Longlife-Service nach Wartungsanzeige, spätestens nach 30.000 km oder 24 Monaten.",
        "skoda, škoda, octavia, fabia, kamiq, karoq, kodiaq, superb, longlife",
    ),
    _interval(
        "Audi",
        "Audi bietet zwei Modelle: Mit festem Intervall ist die kleine Inspektion alle 15.000 km oder 12 Monate "
        "fällig, mit Longlife-Service nach Intervallanzeige, spätestens nach 30.000 km oder 2 Jahren.",
        "audi, a3, a4, a6, q3, q5, longlife",
    ),
    _interval(
        "Toyota",
        "Toyota schreibt feste Intervalle vor: alle 12 Monate oder 15.000 km. Unter erschwerten Bedingungen, "
        "etwa viel Kurzstrecke, alle 6 Monate oder 7.500 km.",
        "toyota, yaris, corolla, c-hr, rav4, hybrid",
    ),
    _interval(
        "Renault",
        "Bei Renault ist die erste Inspektion nach 12 Monaten fällig, die Kilometergrenze liegt je nach Modell "
        "und Baujahr zwischen 15.000 und 30.000 km. Eine Anzeige im Cockpit weist rechtzeitig darauf hin.",
        "renault, clio, captur, megane, mégane",
    ),
    _interval(
        "Dacia",
        "Dacia schreibt feste Intervalle vor. Beim Sandero der zweiten Generation nach Wartungsanzeige oder alle "
        "20.000 km beziehungsweise 12 Monate; ältere Modelle teils schon nach 10.000 bis 15.000 km.",
        "dacia, sandero, duster, stepway",
    ),
    _interval(
        "BMW",
        "BMW wartet nach Bedarf: Der Bordrechner zeigt an, wann der Service fällig ist, spätestens nach 24 Monaten; "
        "bei neueren Modellen liegt der Ölwechsel meist bei etwa 30.000 km.",
        "bmw, 1er, 3er, 5er, x1, x3, dreier, serviceanzeige",
    ),
    _interval(
        "Mercedes",
        "Neuere Mercedes zeigen den fälligen Service (Service A oder B) automatisch an. In der Regel ist er jährlich "
        "fällig; die Kilometergrenze liegt je nach Motor bei etwa 15.000 bis 25.000 km.",
        "mercedes, benz, mercedes-benz, a-klasse, c-klasse, e-klasse, glc, service a, service b",
    ),
    _interval(
        "Peugeot",
        "Bei Peugeot ist die erste Inspektion je nach Motor nach 12 Monaten oder 25.000 bis 30.000 km fällig, "
        "weitere Inspektionen nach Serviceanzeige (flexibler Longlife-Service).",
        "peugeot, 208, 2008, 308, 3008, longlife",
    ),
    _interval(
        "Kia",
        "Bei Kia ist die erste Inspektion nach 12 Monaten vorgesehen; bei älteren Modellen nach 15.000 km, bei "
        "aktuellen Modellen bis 30.000 km. Alle weiteren Inspektionen folgen im gleichen Abstand.",
        "kia, picanto, ceed, sportage, niro",
    ),
]
