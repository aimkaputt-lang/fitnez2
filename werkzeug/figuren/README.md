# Farbige Figuren

Skripte zum Einfärben der Strichzeichnungen. Die App nutzt sie nicht. Die fertigen Bilder liegen in `images/figuren/` und sind noch nicht in der App eingebunden, das passiert erst, wenn alle Gruppen fertig sind.

1. `flaeche.py` nummeriert die geschlossenen Flächen einer Zeichnung.
2. Je Gruppe legt eine Datei (z. B. `brust.py`) fest, welche Fläche Haut, Hose, Metall usw. ist und wo die Muskeln liegen.
3. `pd.py` bereitet die Butterfly-Zeichnung vor (einmal vor `male.py` ausführen).
4. `anker.py` legt fest, an welchem Bildteil beide Positionen übereinanderliegen.
5. `male.py brust` färbt ein, `export.py brust <Ziel>` erzeugt die WebP-Dateien.

Vorlagen: Everkinetic (`everkinetic/data`) und Workout Guide (`@bryllim/workout-guide`), die Pfade stehen oben in `flaeche.py`. Benötigt numpy, opencv, scikit-image und pillow.
