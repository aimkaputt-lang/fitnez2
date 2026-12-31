# Fitnez

Workout-App für iPhone, iPad und Android. Läuft im Browser, lässt sich zum Home-Bildschirm hinzufügen und funktioniert danach auch offline.

- **Workouts:** Pläne mit Übungen, Gewicht und Wiederholungen pro Satz erstellen, starten und abhaken
- **Statistik:** Anzahl der Workouts, Kalender der letzten 30 Tage und letzte Workouts; Fortschritt auf der Seite jeder Übung
- **Übungen:** Kacheln mit Körperbild je Bereich, mit Suche, Bildern der Ausführung und Anleitung, eigene Übungen möglich

## Auf GitHub Pages veröffentlichen

1. Im Repository **Settings > Pages** öffnen.
2. Bei **Source** „Deploy from a branch“ wählen, dann den Branch `main` und den Ordner `/ (root)`. Speichern.
3. Nach etwa einer Minute läuft die App unter https://aimkaputt-lang.github.io/fitnez2/

## Auf iPhone oder iPad installieren

1. Die Adresse in Safari öffnen.
2. **Teilen > Zum Home-Bildschirm** wählen.
3. Erst danach Workouts eintragen: Safari und die installierte App speichern ihre Daten getrennt.

## Daten

Alle Einträge liegen nur auf dem jeweiligen Gerät, nicht auf GitHub. Es gibt keinen automatischen Abgleich zwischen iPhone und iPad. Unter **Statistik > Daten** lässt sich eine Sicherung speichern und auf einem anderen Gerät einlesen. Wird die App vom Home-Bildschirm gelöscht, sind auch ihre Daten weg.

## Lokal starten

`python3 -m http.server` im Projektordner, dann http://localhost:8000 öffnen.

## Bilder und Übungstexte

Die Figuren sind eingefärbte Bearbeitungen von Zeichnungen aus [Workout Guide](https://github.com/bryllim/workout-guide) von Bryl Lim und [Everkinetic](https://github.com/everkinetic/data) und stehen unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Details: [images/LICENSE.md](images/LICENSE.md).

Exercise data by [RepDB](https://repdb.co). Die Muskelangaben stammen aus der kostenlosen Fassung von RepDB, die Anleitungen wurden auf dieser Grundlage neu geschrieben. Bedingungen: [LICENSE-RepDB.md](LICENSE-RepDB.md).

Beide Quellenhinweise müssen in der App (Seite „Daten“) stehen bleiben.
