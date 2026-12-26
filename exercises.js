"use strict";
// Format: Name | Gerät | Typ | Suchbegriffe
// Typ: kg (Gewicht), bw (Körpergewicht), time (Sekunden), cardio (km und Minuten)
// Namen nicht umbenennen: Aus ihnen entstehen die IDs der gespeicherten Einträge.
const EXERCISE_SOURCE = {
  "Brust": `
Bankdrücken|Langhantel|kg|bench press flachbank
Schrägbankdrücken|Langhantel|kg|incline bench press
Negativ-Bankdrücken|Langhantel|kg|decline bench press
Kurzhantel-Bankdrücken|Kurzhantel|kg|dumbbell bench press
Kurzhantel-Schrägbankdrücken|Kurzhantel|kg|incline dumbbell press
Fliegende|Kurzhantel|kg|flys butterfly
Schräge Fliegende|Kurzhantel|kg|incline flys
Kurzhantel-Überzüge|Kurzhantel|kg|pullover
Brustpresse|Maschine|kg|chest press
Schräge Brustpresse|Maschine|kg|incline chest press
Schrägbankdrücken Maschine mit Scheiben|Maschine|kg|plate loaded incline press hammer strength iso lateral schräge brustpresse hebelmaschine
Butterfly|Maschine|kg|pec deck fly
Chest Crossover|Maschine|kg|crossover maschine brust cable crossover machine fly fliegende
Bankdrücken Multipresse|Maschine|kg|smith machine bench press
Cable Crossover|Kabelzug|kg|chest crossover cable fly kabelzug fliegende
Fliegende am unteren Kabel|Kabelzug|kg|low cable fly chest crossover
Liegestütze|Körpergewicht|bw|push up pushup
Erhöhte Liegestütze|Körpergewicht|bw|incline push up
Liegestütze mit erhöhten Füßen|Körpergewicht|bw|decline push up
Brust-Dips|Körpergewicht|bw|chest dips barrenstütz`,
  "Rücken": `
Klimmzüge|Körpergewicht|bw|pull up pullup
Klimmzüge im Untergriff|Körpergewicht|bw|chin up
Klimmzüge im Neutralgriff|Körpergewicht|bw|neutral grip pull up
Unterstützte Klimmzüge|Maschine|kg|assisted pull up
Umgekehrtes Rudern|Körpergewicht|bw|inverted row australian pull up
Latzug zur Brust|Kabelzug|kg|lat pulldown latziehen
Latzug enger Griff|Kabelzug|kg|close grip lat pulldown
Latzug im Untergriff|Kabelzug|kg|reverse grip pulldown
Überzüge am Kabel|Kabelzug|kg|straight arm pulldown pullover
Rudern am Kabelzug|Kabelzug|kg|seated cable row sitzend
Einarmiges Rudern am Kabel|Kabelzug|kg|single arm cable row
Langhantelrudern|Langhantel|kg|barbell row vorgebeugt
Pendlay Row|Langhantel|kg|rudern
T-Bar-Rudern|Langhantel|kg|t-bar row
Kurzhantelrudern|Kurzhantel|kg|dumbbell row einarmig
Rudern mit Brustauflage|Kurzhantel|kg|chest supported row
Rudermaschine (Kraftgerät)|Maschine|kg|machine row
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
Vorgebeugtes Seitheben|Kurzhantel|kg|rear delt fly reverse hintere schulter
Reverse Butterfly|Maschine|kg|rear delt hintere schulter
Reverse Flys am Kabel|Kabelzug|kg|rear delt hintere schulter
Face Pulls|Kabelzug|kg|hintere schulter
Aufrechtes Rudern|Langhantel|kg|upright row
Außenrotation am Kabel|Kabelzug|kg|external rotation rotatorenmanschette
Innenrotation am Kabel|Kabelzug|kg|internal rotation rotatorenmanschette
Band Pull-Aparts|Widerstandsband|bw|hintere schulter
Pike Push-ups|Körpergewicht|bw|liegestütze schulter
Handstand-Liegestütze|Körpergewicht|bw|handstand push up
Kettlebell Clean and Press|Kettlebell|kg|umsetzen ganzkörper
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
Konzentrationscurls|Kurzhantel|kg|concentration curl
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
Überkopf-Trizepsstrecken am Kabel|Kabelzug|kg|overhead triceps extension
Überkopf-Trizepsstrecken Kurzhantel|Kurzhantel|kg|overhead triceps extension
Stirndrücken|SZ-Stange|kg|skull crusher french press
Enges Bankdrücken|Langhantel|kg|close grip bench press
Trizeps-Kickbacks|Kurzhantel|kg|kickback
Trizepsmaschine|Maschine|kg|triceps extension machine
Dip-Maschine|Maschine|kg|dips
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
Rumänisches Kreuzheben Kurzhantel|Kurzhantel|kg|romanian deadlift rdl
Gestrecktes Kreuzheben|Langhantel|kg|stiff leg deadlift
Ausfallschritte|Kurzhantel|kg|lunges
Gehende Ausfallschritte|Kurzhantel|kg|walking lunges
Ausfallschritte rückwärts|Kurzhantel|kg|reverse lunges
Bulgarische Split Squats|Kurzhantel|kg|bulgarian split squat kniebeugen
Step-ups|Kurzhantel|kg|aufsteiger box
Adduktorenmaschine|Maschine|kg|adductor innenschenkel
Kniebeugen ohne Gewicht|Körpergewicht|bw|air squat bodyweight
Pistol Squats|Körpergewicht|bw|einbeinige kniebeuge
Sissy Squats|Körpergewicht|bw|quadrizeps
Nordic Curls|Körpergewicht|bw|beinbeuger hamstring
Wandsitzen|Körpergewicht|time|wall sit
Wadenheben stehend|Maschine|kg|standing calf raise waden
Wadenheben sitzend|Maschine|kg|seated calf raise waden
Wadenheben an der Beinpresse|Maschine|kg|calf press waden
Wadenheben ohne Gewicht|Körpergewicht|bw|calf raise waden
Hip Thrust|Langhantel|kg|glute gesäß hüftheben po gesäß
Hip Thrust Maschine|Maschine|kg|glute gesäß po gesäß
Glute Bridge|Körpergewicht|bw|brücke gesäß beckenheben po gesäß
Einbeinige Glute Bridge|Körpergewicht|bw|brücke gesäß po gesäß
Sumo-Kreuzheben|Langhantel|kg|sumo deadlift po gesäß
Kabel-Kickbacks|Kabelzug|kg|glute kickback gesäß po gesäß
Glute-Kickback-Maschine|Maschine|kg|gesäß po gesäß
Abduktorenmaschine|Maschine|kg|abductor außenschenkel po gesäß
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
Oberschenkelvorderseite dehnen|Körpergewicht|time|stretching quadrizeps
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
  const [name, gear, type, tags] = line.split("|");
  return { id: normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), name, cat, gear, type, tags };
}));
