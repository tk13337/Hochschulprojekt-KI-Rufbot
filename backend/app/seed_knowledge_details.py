"""Leistungsdetails und weitere Leistungen des fiktiven Testunternehmens NordWerk Kfz-Service.

Ergänzt die Wissensbasis um Ablauf, Dauer und Umfang einzelner Leistungen, damit der
Sprachagent Detailfragen beantworten kann („Wie lange dauert …?“, „Was muss ich mitbringen?“).
Alle Angaben sind frei erfunden (Testdaten eines Hochschulprojekts).

Jeder Eintrag: (Kategorie, Titel, Inhalt, Suchbegriffe). Die Suchbegriffe enthalten typische
Formulierungen von Anrufern, weil die Wissenssuche über Wortübereinstimmungen arbeitet.
"""

from app.models.enums import KnowledgeCategory

K = KnowledgeCategory

KNOWLEDGE_DETAILS: list[tuple[KnowledgeCategory, str, str, str]] = [
    # --- Inspektion ---------------------------------------------------------------------
    (
        K.LEISTUNGSDETAILS,
        "Inspektion: Ablauf und Dauer",
        "Bei der Inspektion prüfen wir Ihr Fahrzeug nach dem Wartungsplan des Herstellers: Motoröl und Filter, "
        "Bremsen, Beleuchtung, Flüssigkeitsstände, Reifen, Batterie und Fahrwerk. Die Inspektion dauert meist "
        "2 bis 4 Stunden. Sie können warten oder das Auto morgens bringen und nachmittags abholen. Stellen wir "
        "zusätzliche Mängel fest, rufen wir Sie vorher an – ohne Ihre Freigabe führen wir keine weiteren Arbeiten aus.",
        "inspektion, wartung, service, ablauf, dauer, dauert, lange, wie lange, umfang, enthalten, prüfen, check",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Inspektion: Was bitte mitbringen?",
        "Bitte bringen Sie zur Inspektion den Fahrzeugschein (Zulassungsbescheinigung Teil I), das Serviceheft "
        "oder die Zugangsdaten zum digitalen Serviceheft sowie, falls vorhanden, den Schlüssel für Felgenschlösser mit.",
        "mitbringen, mitnehmen, unterlagen, dokumente, fahrzeugschein, serviceheft, inspektion, brauche",
    ),
    # --- Reifen -------------------------------------------------------------------------
    (
        K.LEISTUNGSDETAILS,
        "Reifenwechsel: Ablauf und Dauer",
        "Ein Räderwechsel dauert mit Termin etwa 30 bis 45 Minuten. Dabei prüfen wir Profiltiefe, Reifenalter und "
        "Luftdruck und lernen bei Bedarf die Reifendrucksensoren neu an. Gesetzlich vorgeschrieben sind mindestens "
        "1,6 Millimeter Profil; wir empfehlen bei Winterreifen mindestens 4 Millimeter.",
        "reifenwechsel, räderwechsel, reifen, räder, wechsel, dauer, dauert, lange, wie lange, profil, profiltiefe, luftdruck",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Reifeneinlagerung: So funktioniert es",
        "Ihre Räder lagern wir eine Saison lang trocken und sicher ein. Vor der Einlagerung werden sie gereinigt und "
        "der Zustand wird dokumentiert. Beim nächsten Wechsel sind sie zum vereinbarten Termin bereit.",
        "einlagern, einlagerung, reifenhotel, lagern, aufbewahren, räder, reifen, saison",
    ),
    # --- Hauptuntersuchung ----------------------------------------------------------------
    (
        K.LEISTUNGSDETAILS,
        "Hauptuntersuchung: Ablauf",
        "Die Hauptuntersuchung mit Abgasuntersuchung nimmt dienstags und donnerstags ein externer Prüfingenieur in "
        "unserer Werkstatt ab und dauert etwa eine Stunde. Auf Wunsch machen wir vorher einen Vorab-Check. Werden "
        "Mängel festgestellt, besprechen wir die Reparatur mit Ihnen und organisieren die Nachprüfung. Bitte bringen "
        "Sie den Fahrzeugschein mit.",
        "tüv, hu, au, hauptuntersuchung, ablauf, dauer, dauert, mängel, nachprüfung, prüfingenieur, plakette, mitbringen",
    ),
    # --- Klima und Öl --------------------------------------------------------------------
    (
        K.LEISTUNGSDETAILS,
        "Klimaservice: Was wird gemacht?",
        "Beim Klimaservice saugen wir das Kältemittel ab, prüfen die Anlage auf Dichtheit, füllen die richtige Menge "
        "neu ein und desinfizieren das Lüftungssystem. Das dauert etwa eine Stunde. Riecht die Lüftung muffig oder "
        "kühlt die Anlage schlecht, ist ein Klimaservice sinnvoll.",
        "klima, klimaanlage, klimaservice, kältemittel, desinfektion, riecht, geruch, kühlt nicht, ablauf, dauer",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Ölwechsel: Ablauf und Dauer",
        "Beim Ölwechsel verwenden wir ein Motoröl mit der Freigabe Ihres Herstellers und tauschen den Ölfilter. "
        "Die Entsorgung des Altöls ist inklusive. Der Ölwechsel dauert etwa 30 Minuten.",
        "öl, ölwechsel, motoröl, ölfilter, ablauf, dauer, dauert, wie lange, freigabe",
    ),
    # --- Neue Leistungen -----------------------------------------------------------------
    (
        K.LEISTUNGEN,
        "Bremsenservice",
        "Wir prüfen Bremsbeläge, Bremsscheiben und Bremsflüssigkeit und tauschen verschlissene Teile. Viele Hersteller "
        "empfehlen, die Bremsflüssigkeit alle zwei Jahre zu wechseln. Quietscht oder schleift die Bremse, sollten Sie "
        "das zeitnah prüfen lassen.",
        "bremse, bremsen, bremsbeläge, bremsbelag, beläge, belagwechsel, bremsbelagwechsel, bremsscheiben, scheiben, bremsflüssigkeit, quietscht, schleift",
    ),
    (
        K.PREISE,
        "Preis Bremsenservice",
        "Bremsbeläge vorne wechseln ab 129 Euro, Bremsbeläge und Bremsscheiben vorne ab 289 Euro, Bremsflüssigkeit "
        "wechseln 69 Euro – jeweils inklusive Material, je nach Fahrzeug. Vorher erhalten Sie einen kostenlosen Kostenvoranschlag.",
        "kosten, kostet, preis, bremse, bremsen, bremsbeläge, bremsbelag, belagwechsel, bremsbelagwechsel, bremsscheiben, bremsflüssigkeit",
    ),
    (
        K.LEISTUNGEN,
        "Batterie-Check und Batteriewechsel",
        "Wir testen Ihre Autobatterie kostenlos und tauschen sie bei Bedarf aus, inklusive Anlernen im Fahrzeug, falls "
        "nötig. Springt Ihr Auto schlecht an, besonders im Winter, lohnt sich ein Batterie-Check.",
        "batterie, autobatterie, akku, starthilfe, springt nicht an, anspringen, batterietest, winter",
    ),
    (
        K.PREISE,
        "Preis Batterie",
        "Der Batterietest ist kostenlos. Ein Batteriewechsel kostet ab 149 Euro inklusive neuer Batterie und Einbau, je nach Fahrzeug.",
        "kosten, kostet, preis, batterie, batteriewechsel, batterietest",
    ),
    (
        K.LEISTUNGEN,
        "Hol- und Bringservice",
        "Im Stadtgebiet Flensburg holen wir Ihr Fahrzeug auf Wunsch ab und bringen es nach der Reparatur zurück, "
        "nach Verfügbarkeit. Bitte bei der Terminanfrage angeben.",
        "abholen, abholung, bringen, bringservice, holservice, hol- und bringservice, zuhause, abholservice",
    ),
    (
        K.PREISE,
        "Preis Hol- und Bringservice",
        "Der Hol- und Bringservice im Stadtgebiet Flensburg kostet 25 Euro pro Auftrag.",
        "kosten, kostet, preis, abholen, abholung, bringservice, holservice",
    ),
    # --- Unfall, E-Autos, Organisatorisches -----------------------------------------------
    (
        K.LEISTUNGSDETAILS,
        "Unfallschaden: Ablauf",
        "Nach einem Unfall sehen wir uns den Schaden an und erstellen einen kostenlosen Kostenvoranschlag. Auf Wunsch "
        "organisieren wir ein Gutachten über einen Partner-Sachverständigen und unterstützen bei der Abwicklung mit "
        "Ihrer Versicherung. Während der Reparatur können Sie einen Ersatzwagen reservieren.",
        "unfall, unfallschaden, schaden, blechschaden, karosserie, versicherung, gutachten, ablauf, delle, kratzer",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Elektro- und Hybridfahrzeuge: Was wir machen",
        "Bei Elektro- und Hybridfahrzeugen übernehmen wir Inspektion, Bremsen, Reifen, Klimaservice und Fahrwerk. "
        "Arbeiten an Hochvoltkomponenten führen nur dafür geschulte Mitarbeiter durch. Die Hochvoltbatterie selbst "
        "reparieren wir nicht – dafür vermitteln wir an eine Fachwerkstatt des Herstellers.",
        "elektro, e-auto, elektroauto, hybrid, hochvolt, wartung, inspektion, leistungen, was",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Fahrzeugabgabe und Abholung",
        "Sie können Ihr Fahrzeug ab 7:30 Uhr bringen und während der Öffnungszeiten abholen (Montag bis Freitag bis "
        "17:30 Uhr, Samstag bis 12 Uhr). Bezahlt wird bei der Abholung. Ist Ihr Auto früher fertig, rufen wir Sie an.",
        "abgabe, abgeben, bringen, abholen, abholung, wann fertig, fertig, schlüssel, wann kann ich",
    ),
    (
        K.LEISTUNGSDETAILS,
        "Gewährleistung auf Reparaturen",
        "Auf unsere Reparaturen gilt die gesetzliche Gewährleistung. Für Ersatzteile gelten zusätzlich die Garantien "
        "der Hersteller. Bei Fragen zu einem konkreten Fall ruft Sie ein Mitarbeiter zurück.",
        "gewährleistung, garantie, reklamation, mangel, nachbesserung, defekt nach reparatur",
    ),
]
