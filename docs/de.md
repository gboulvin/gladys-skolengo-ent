# Skolengo (ENT)

Stundenplan und Hausaufgaben der Skolengo/Kosmos-ENT (ergänzt PRONOTE und EcoleDirecte). Cloud-Dienst, nur Frankreich.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche nach **Skolengo (ENT)** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Melde dich einmal außerhalb von Gladys in der Skolengo-ENT deiner Schule an, um ein OpenID-Connect-Refresh-Token zu erhalten (dieselbe Anmeldung wie in der Skolengo-App). Öffne dann den Tab **Konfiguration** und trage ein: die Discovery-URL (`.well-known/openid-configuration`) deiner ENT, die Client-ID (und das Secret, falls nötig), das Refresh-Token und die Schüler-ID. Zeitzone, Tage im Voraus (Standard 14) und Aktualisierungsintervall (Standard 15 Minuten, mindestens 5) sind optional. Klicke auf **Verbindung testen**: Die Integration liest deine Daten und zeigt ihren Status. Lehnt Skolengo das Token ab, füge ein neues ein. Der Dienst erneuert das Token, die Integration speichert das neue selbst.

## Verwendung

Nach der Konfiguration füge das Gerät **Skolengo** über den Suchbildschirm hinzu. Es hat fünf schreibgeschützte Sensoren: offene Hausaufgaben, Stunden heute, heute entfallene Stunden (Zähler), nächste Stunde und nächste Hausaufgabe (Texte). Sie werden im gewählten Intervall aktualisiert und lassen sich in Dashboards und Szenen nutzen. Die Endpunkte für Stundenplan und Hausaufgaben stammen aus der Skolengo-App; es ist keine offizielle öffentliche API und sie kann sich ändern.

## Szenen und Dashboards

**Auslöser**: _Neue Hausaufgabe_ (Filter nach Fach; Variablen: Fach, Titel, Fälligkeitsdatum) und _Stunde entfällt_ (Variablen: Fach, Titel, Beginn, Raum). Sie lösen einmal pro neuem Eintrag aus, nie beim ersten Lesen nach einem Start. **Aktion**: _Skolengo aktualisieren_ liest die Daten sofort und liefert offene Hausaufgaben, Stunden heute und heute entfallene Stunden. **Widget**: _Schulübersicht_ zeigt die Zähler, die nächste Stunde und Hausaufgabe, die Liste der offenen Hausaufgaben und einen Aktualisieren-Knopf.

## Grenzen

Nur die ersten 10 neuen Einträge eines Lesevorgangs lösen aus. Die Liste bereits gesehener Hausaufgaben liegt im Speicher: Nach einem Neustart beginnt das erste Lesen wieder still.

## Hilfe

Fragen oder Probleme? Frage im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-skolengo-ent/issues).
