"use strict";
// Format: Name | Gerät | Typ | Suchbegriffe | ID | zusätzlich in Kategorie
// Typ: kg (Gewicht), bw (Körpergewicht), time (Sekunden), cardio (km und Minuten)
// Ohne ID entsteht sie aus dem Namen. Beim Umbenennen die alte ID hinten eintragen, sonst gehen gespeicherte Einträge verloren.
const EXERCISE_SOURCE = {
  "Brust": `
Bankdrücken|Langhantel|kg|bench press flachbank
Schrägbankdrücken|Langhantel|kg|incline bench press
Negativ-Bankdrücken|Langhantel|kg|decline bench press
Kurzhantel-Bankdrücken|Kurzhantel|kg|dumbbell bench press
Schrägbank Kurzhantel|Kurzhantel|kg|incline dumbbell press kurzhantel-schrägbankdrücken|kurzhantel-schraegbankdruecken
Fliegende|Kurzhantel|kg|flys butterfly
Schräge Fliegende|Kurzhantel|kg|incline flys
Kurzhantel-Überzüge|Kurzhantel|kg|pullover
Brustpresse|Maschine|kg|chest press
Schräge Brustpresse|Maschine|kg|incline chest press
Schrägbank mit Scheiben|Maschine|kg|plate loaded incline press hammer strength iso lateral schräge brustpresse hebelmaschine schrägbankdrücken maschine mit scheiben|schraegbankdruecken-maschine-mit-scheiben
Butterfly|Maschine|kg|pec deck fly
Chest Crossover|Maschine|kg|crossover maschine brust cable crossover machine fly fliegende
Bankdrücken Multipresse|Maschine|kg|smith machine bench press
Cable Crossover|Kabelzug|kg|chest crossover cable fly kabelzug fliegende
Fliegende Kabel unten|Kabelzug|kg|low cable fly chest crossover fliegende am unteren kabel|fliegende-am-unteren-kabel
Liegestütze|Körpergewicht|bw|push up pushup
Erhöhte Liegestütze|Körpergewicht|bw|incline push up
Liegestütze Füße erhöht|Körpergewicht|bw|decline push up liegestütze mit erhöhten füßen|liegestuetze-mit-erhoehten-fuessen
Dip-Maschine (Brust)|Maschine|kg|dips seated chest dip machine dipmaschine untere brust
Unterstützte Dips (Brust)|Maschine|kg|dip-maschine dipmaschine assistenzmaschine kniepolster kniend assisted dips chest
Brust-Dips|Körpergewicht|bw|chest dips barrenstütz`,
  "Rücken": `
Klimmzüge (normal)|Körpergewicht|bw|pull up pullup normaler griff enger griff eng schulterbreit obergriff|klimmzuege
Klimmzüge (breit)|Körpergewicht|bw|wide grip pull up pullup breiter griff weiter griff obergriff
Klimmzüge Untergriff|Körpergewicht|bw|chin up klimmzüge im untergriff|klimmzuege-im-untergriff
Klimmzüge Neutralgriff|Körpergewicht|bw|neutral grip pull up klimmzüge im neutralgriff|klimmzuege-im-neutralgriff
Unterstützte Klimmzüge|Maschine|kg|assisted pull up
Umgekehrtes Rudern|Körpergewicht|bw|inverted row australian pull up
Latzug zur Brust|Kabelzug|kg|lat pulldown latziehen
Latzug enger Griff|Kabelzug|kg|close grip lat pulldown
Latzug Untergriff|Kabelzug|kg|reverse grip pulldown latzug im untergriff|latzug-im-untergriff
Überzüge am Kabel|Kabelzug|kg|straight arm pulldown pullover
Rudern am Kabelzug|Kabelzug|kg|seated cable row sitzend
Einarmiges Kabelrudern|Kabelzug|kg|single arm cable row einarmiges rudern am kabel|einarmiges-rudern-am-kabel
Langhantel-Rudern|Langhantel|kg|barbell row vorgebeugt langhantelrudern|langhantelrudern
Pendlay Row|Langhantel|kg|rudern
T-Bar-Rudern frei|Langhantel|kg|t-bar row tbar ohne polster|t-bar-rudern
Kurzhantel-Rudern|Kurzhantel|kg|dumbbell row einarmig kurzhantelrudern|kurzhantelrudern
Rudern mit Brustauflage|Kurzhantel|kg|chest supported row
T-Bar-Rudern mit Polster|Maschine|kg|vorgebeugtes rudern maschine rudermaschine mit scheiben plate loaded t-bar row tbar brustpolster chest supported row|rudern-vorgebeugt-maschine
Rudermaschine sitzend|Maschine|kg|seated machine row rudern an der maschine rudermaschine kraft (kraftgerät) steckgewicht stift gewichtsblock|rudermaschine-kraftgeraet
Kreuzheben|Langhantel|kg|deadlift
Rack Pulls|Langhantel|kg|teilkreuzheben
Good Mornings|Langhantel|kg|rückenstrecker
Hyperextensions|Körpergewicht|bw|rückenstrecker back extension
Rückenstrecker-Maschine|Maschine|kg|back extension
Superman|Körpergewicht|time|unterer rücken
Shrugs Langhantel|Langhantel|kg|schulterheben nacken trapez
Shrugs Kurzhantel|Kurzhantel|kg|schulterheben nacken trapez
Dead Hang|Körpergewicht|time|aushängen griffkraft unterarme
Farmers Walk|Kurzhantel|time|farmers carry griffkraft ganzkörper`,
  "Schultern": `
Schulterdrücken Langhantel|Langhantel|kg|overhead press military press
Schulterdrücken Kurzhantel|Kurzhantel|kg|dumbbell shoulder press
Arnold Press|Kurzhantel|kg|schulterdrücken
Schulterpresse|Maschine|kg|shoulder press
Push Press|Langhantel|kg|schulterdrücken schwung
Landmine Press|Langhantel|kg|schulterdrücken
Seitheben|Kurzhantel|kg|lateral raise
Seitheben am Kabel|Kabelzug|kg|cable lateral raise
Seitheben Maschine|Maschine|kg|lateral raise machine
Frontheben|Kurzhantel|kg|front raise
Frontheben am Kabel|Kabelzug|kg|cable front raise
Vorgebeugtes Seitheben|Kurzhantel|kg|rear delt fly reverse flys kurzhantel hintere schulter|vorgebeugtes-seitheben|Rücken
Reverse Flys Maschine|Maschine|kg|reverse butterfly rear delt hintere schulter|reverse-butterfly|Rücken
Reverse Flys am Kabel|Kabelzug|kg|rear delt hintere schulter|reverse-flys-am-kabel|Rücken
Face Pulls|Kabelzug|kg|hintere schulter
Aufrechtes Rudern|Langhantel|kg|upright row
Außenrotation am Kabel|Kabelzug|kg|external rotation rotatorenmanschette
Innenrotation am Kabel|Kabelzug|kg|internal rotation rotatorenmanschette
Band Pull-Aparts|Widerstandsband|bw|hintere schulter
Pike Push-ups|Körpergewicht|bw|liegestütze schulter
Handstand-Liegestütze|Körpergewicht|bw|handstand push up
Kettlebell Clean & Press|Kettlebell|kg|umsetzen ganzkörper kettlebell clean and press|kettlebell-clean-and-press
Kettlebell Snatch|Kettlebell|kg|reißen ganzkörper
Turkish Get-up|Kettlebell|kg|türkisches aufstehen ganzkörper
Umsetzen und Stoßen|Langhantel|kg|clean and jerk ganzkörper
Reißen|Langhantel|kg|snatch ganzkörper`,
  "Bizeps": `
Langhantel-Curls|Langhantel|kg|barbell curl
SZ-Curls|SZ-Stange|kg|ez bar curl
Kurzhantel-Curls|Kurzhantel|kg|dumbbell curl
Hammercurls|Kurzhantel|kg|hammer curl
Schrägbank-Curls|Kurzhantel|kg|incline curl
Konzentrations-Curls|Kurzhantel|kg|concentration curl konzentrationscurls|konzentrationscurls
Scottcurls|SZ-Stange|kg|preacher curl larry scott
Spider Curls|Kurzhantel|kg|bizeps
Curls am Kabel|Kabelzug|kg|cable curl
Hammercurls am Seil|Kabelzug|kg|rope hammer curl
Bizepsmaschine|Maschine|kg|bicep curl machine
Band-Curls|Widerstandsband|bw|band curl
Handgelenk-Curls|Langhantel|kg|wrist curl unterarme
Reverse Handgelenk-Curls|Kurzhantel|kg|reverse wrist curl unterarme
Reverse Curls|SZ-Stange|kg|unterarm obergriff unterarme
Plate Pinch|Hantelscheibe|time|griffkraft unterarme`,
  "Trizeps": `
Trizepsdrücken am Kabel|Kabelzug|kg|triceps pushdown
Trizepsdrücken am Seil|Kabelzug|kg|rope pushdown
Überkopf-Trizeps am Kabel|Kabelzug|kg|overhead triceps extension überkopf-trizepsstrecken am kabel|ueberkopf-trizepsstrecken-am-kabel
Überkopf-Trizeps Kurzhantel|Kurzhantel|kg|overhead triceps extension überkopf-trizepsstrecken kurzhantel|ueberkopf-trizepsstrecken-kurzhantel
Stirndrücken|SZ-Stange|kg|skull crusher french press
Enges Bankdrücken|Langhantel|kg|close grip bench press
Trizeps-Kickbacks|Kurzhantel|kg|kickback
Trizeps-Maschine|Maschine|kg|triceps extension machine trizepsmaschine|trizepsmaschine
Dip-Maschine (Trizeps)|Maschine|kg|dips seated triceps dip machine dipmaschine dip-maschine|dip-maschine
Unterstützte Dips (Trizeps)|Maschine|kg|dip-maschine dipmaschine assistenzmaschine kniepolster kniend assisted dips triceps
Trizeps-Dips|Körpergewicht|bw|barrenstütz
Bank-Dips|Körpergewicht|bw|bench dips
Enge Liegestütze|Körpergewicht|bw|diamond push up`,
  "Beine": `
Kniebeugen|Langhantel|kg|squat back squat
Frontkniebeugen|Langhantel|kg|front squat
Kniebeugen Multipresse|Maschine|kg|smith machine squat
Goblet Squat|Kurzhantel|kg|kniebeugen
Hackenschmidt-Kniebeugen|Maschine|kg|hack squat
Beinpresse|Maschine|kg|leg press
Beinstrecker|Maschine|kg|leg extension quadrizeps
Beinbeuger liegend|Maschine|kg|lying leg curl
Beinbeuger sitzend|Maschine|kg|seated leg curl
Rumänisches Kreuzheben|Langhantel|kg|romanian deadlift rdl beinbeuger
Rumän. Kreuzheben Kurzhantel|Kurzhantel|kg|romanian deadlift rdl rumänisches kreuzheben kurzhantel|rumaenisches-kreuzheben-kurzhantel
Gestrecktes Kreuzheben|Langhantel|kg|stiff leg deadlift
Ausfallschritte|Kurzhantel|kg|lunges
Gehende Ausfallschritte|Kurzhantel|kg|walking lunges
Ausfallschritte rückwärts|Kurzhantel|kg|reverse lunges
Bulgarische Split Squats|Kurzhantel|kg|bulgarian split squat kniebeugen
Step-ups|Kurzhantel|kg|aufsteiger box
Adduktoren-Maschine|Maschine|kg|adductor innenschenkel adduktorenmaschine|adduktorenmaschine
Kniebeugen ohne Gewicht|Körpergewicht|bw|air squat bodyweight
Pistol Squats|Körpergewicht|bw|einbeinige kniebeuge
Sissy Squats|Körpergewicht|bw|quadrizeps
Nordic Curls|Körpergewicht|bw|beinbeuger hamstring
Wandsitzen|Körpergewicht|time|wall sit
Wadenheben stehend|Maschine|kg|standing calf raise waden
Wadenheben sitzend|Maschine|kg|seated calf raise waden
Wadenheben Beinpresse|Maschine|kg|calf press waden wadenheben an der beinpresse|wadenheben-an-der-beinpresse
Wadenheben ohne Gewicht|Körpergewicht|bw|calf raise waden
Hip Thrust|Langhantel|kg|glute gesäß hüftheben po gesäß
Hip Thrust Maschine|Maschine|kg|glute gesäß po gesäß
Glute Bridge|Körpergewicht|bw|brücke gesäß beckenheben po gesäß
Einbeinige Glute Bridge|Körpergewicht|bw|brücke gesäß po gesäß
Sumo-Kreuzheben|Langhantel|kg|sumo deadlift po gesäß
Kabel-Kickbacks|Kabelzug|kg|glute kickback gesäß po gesäß
Glute-Kickback-Maschine|Maschine|kg|gesäß po gesäß
Abduktoren-Maschine|Maschine|kg|abductor außenschenkel po gesäß abduktorenmaschine|abduktorenmaschine
Hüftabduktion am Kabel|Kabelzug|kg|hip abduction po gesäß
Cable Pull-Through|Kabelzug|kg|gesäß po gesäß
Donkey Kicks|Körpergewicht|bw|vierfüßler gesäß po gesäß
Fire Hydrants|Körpergewicht|bw|vierfüßler gesäß po gesäß
Clamshells|Widerstandsband|bw|muschel hüfte po gesäß
Seitwärtsgehen mit Band|Widerstandsband|bw|lateral band walk po gesäß
Kettlebell Swings|Kettlebell|kg|schwingen ganzkörper
Thrusters|Langhantel|kg|kniebeuge schulterdrücken ganzkörper
Umsetzen|Langhantel|kg|clean power clean ganzkörper
Trap-Bar-Kreuzheben|Trap Bar|kg|hex bar deadlift ganzkörper
Wall Balls|Medizinball|kg|wandball ganzkörper
Box Jumps|Körpergewicht|bw|kastensprünge ganzkörper`,
  "Bauch": `
Crunches|Körpergewicht|bw|bauchpressen
Sit-ups|Körpergewicht|bw|situps
Reverse Crunches|Körpergewicht|bw|unterer bauch
Fahrrad-Crunches|Körpergewicht|bw|bicycle crunch
Beinheben liegend|Körpergewicht|bw|leg raise
Beinheben hängend|Körpergewicht|bw|hanging leg raise
Knieheben hängend|Körpergewicht|bw|hanging knee raise
Klappmesser|Körpergewicht|bw|v-ups
Plank|Körpergewicht|time|unterarmstütz planke
Seitstütz|Körpergewicht|time|side plank
Hollow Hold|Körpergewicht|time|core
L-Sit|Körpergewicht|time|core
Mountain Climbers|Körpergewicht|time|bergsteiger
Russian Twist|Körpergewicht|bw|schräge bauchmuskeln
Dead Bug|Körpergewicht|bw|core käfer
Bird Dog|Körpergewicht|bw|core vierfüßler
Ab Wheel Rollout|Bauchroller|bw|ab roller
Kabel-Crunches|Kabelzug|kg|cable crunch
Bauchmaschine|Maschine|kg|ab crunch machine
Holzhacker am Kabel|Kabelzug|kg|woodchopper
Pallof Press|Kabelzug|kg|anti rotation core
Medizinball-Slams|Medizinball|kg|ball slam ganzkörper`,
  "Cardio": `
Laufen|Draußen|cardio|running joggen
Laufband|Maschine|cardio|treadmill joggen
Gehen|Draußen|cardio|walking spazieren
Wandern|Draußen|cardio|hiking
Radfahren|Draußen|cardio|cycling fahrrad
Ergometer|Maschine|cardio|bike fahrrad heimtrainer
Spinning|Maschine|cardio|indoor cycling fahrrad
Crosstrainer|Maschine|cardio|elliptical ellipsentrainer
Rudergerät (Ausdauer)|Maschine|cardio|rowing ergometer
Stairmaster|Maschine|cardio|treppensteiger stepper
Schwimmen|Wasser|cardio|swimming
Seilspringen|Springseil|time|jump rope
Burpees|Körpergewicht|bw|hiit ganzkörper
Hampelmänner|Körpergewicht|time|jumping jacks ganzkörper
Bear Crawl|Körpergewicht|time|bärengang ganzkörper
Battle Ropes|Seil|time|hiit ganzkörper
Schlitten schieben|Schlitten|time|sled push ganzkörper`,
  "Dehnen": `
Hüftbeuger-Dehnung|Körpergewicht|time|stretching hip flexor
Beinrückseite dehnen|Körpergewicht|time|stretching hamstring
Oberschenkel vorne dehnen|Körpergewicht|time|stretching quadrizeps oberschenkelvorderseite dehnen|oberschenkelvorderseite-dehnen
Wadendehnung|Körpergewicht|time|stretching calf
Brustdehnung|Körpergewicht|time|stretching chest
Schulterdehnung|Körpergewicht|time|stretching shoulder
Taubenhaltung|Körpergewicht|time|pigeon pose stretching yoga
Kindhaltung|Körpergewicht|time|child pose stretching yoga
Katze-Kuh|Körpergewicht|bw|cat cow mobilität
Herabschauender Hund|Körpergewicht|time|downward dog yoga
Tiefe Hocke halten|Körpergewicht|time|deep squat mobilität`
};
const normalize = s => String(s).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
const CATEGORIES = Object.keys(EXERCISE_SOURCE);
const BUILTIN_EXERCISES = CATEGORIES.flatMap(cat => EXERCISE_SOURCE[cat].trim().split("\n").map(line => {
  const [name, gear, type, tags, id, also] = line.split("|");
  return { id: id || normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), name, cat, also, gear, type, tags };
}));
