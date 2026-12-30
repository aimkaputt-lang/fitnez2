# Farbige Figuren

Skripte zum Einfärben der Strichzeichnungen. Die App nutzt sie nicht. Die fertigen Bilder liegen in `images/figuren/`.

1. `flaeche.py` nummeriert die geschlossenen Flächen einer Zeichnung.
2. Je Gruppe legt eine Datei (z. B. `brust.py`) fest, welche Fläche Haut, Hose, Metall usw. ist und wo die Muskeln liegen.
3. `pd.py` bereitet die Butterfly-Zeichnung vor (einmal vor `male.py` ausführen).
4. `anker.py` legt fest, an welchem Bildteil beide Positionen übereinanderliegen.
5. `male.py brust` färbt ein (Ergebnis in `fertig/`).
6. `stufe1.py` leitet daraus Linien und Flächen ab, `stufe2.py` zeichnet die Figuren im aktuellen Stil nach `gross/`. Beide nehmen optional Übungs-IDs.
7. `reparatur.py` ergänzt Geräteteile und Seile, die in den Vorlagen fehlen. `stufe2.py` nutzt es automatisch.
8. `export.py <Ziel>` erzeugt die WebP-Dateien in zwei Größen, `blatt.py` eine Übersicht zum Prüfen.

Vorlagen: Everkinetic (`everkinetic/data`) und Workout Guide (`@bryllim/workout-guide`), die Pfade stehen oben in `flaeche.py`. Benötigt numpy, opencv, scikit-image und pillow.
