"use strict";
const KEY = "fitnez2.v1";
const TYPES = {
  kg: { label: "Gewicht und Wiederholungen", w: "kg", r: "Wdh." },
  bw: { label: "Körpergewicht (Zusatzgewicht möglich)", w: "+ kg", r: "Wdh." },
  time: { label: "Zeit halten", w: "+ kg", r: "Sek." },
  cardio: { label: "Strecke und Zeit", w: "km", r: "Min." }
};
const $ = s => document.querySelector(s);
const main = $("#main"), dialog = $("#dialog"), planDialog = $("#plan"), askDialog = $("#ask"), menu = $("#menu"), tip = $("#tip");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sign = (d, cls = "") => `<svg class="sign ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, plus = sign("M12 3v18M3 12h18"), pen = sign("M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"), cross = sign("M4.5 4.5l15 15M19.5 4.5l-15 15", "no"), tick = sign("M3.5 13l5.5 5.5L20.5 6"), trash = sign("M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 14h10l1-14M10 11v5.5M14 11v5.5", "trash");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fmt = (n, d = 2) => n == null ? "" : n.toLocaleString("de-DE", { maximumFractionDigits: d });
const day = (t, o = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) => new Date(t).toLocaleDateString("de-DE", o);
const shortDay = t => day(t, { day: "numeric", month: "numeric" });
const inputNum = n => n == null ? "" : String(n).replace(".", ",");

/* ---------- Daten ---------- */
const num = v => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const str = (v, max = 100) => typeof v === "string" ? v.slice(0, max) : "";
const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
const count = (v, fallback, max) => Math.min(max, Math.max(1, Math.round(num(v) || fallback)));

// Pause nach dem Satz in Sekunden. Kurzzeitig stand sie an der Übung statt am Satz.
const REST_MAX = 3599, REST_NEW = 120;
function restOf(set, item) {
  const rest = Math.min(REST_MAX, Math.round(num(set.rest) ?? num(item?.rest) ?? 0));
  return rest ? { rest } : {};
}
// Früher stand in Vorlagen nur die Anzahl der Sätze und ein gemeinsames Ziel.
function planSets(i) {
  const sets = arr(i.sets).slice(0, 20).map(x => ({ w: num(x.w), r: num(x.r), ...restOf(x, i) }));
  return sets.length ? sets : Array.from({ length: count(i.sets, 3, 20) }, () => ({ w: null, r: num(i.reps), ...restOf({}, i) }));
}
function cleanSession(s) {
  const start = num(s.start) || Date.now();
  return {
    id: str(s.id) || uid(), name: str(s.name) || "Workout", start, end: num(s.end), updated: num(s.updated) || start,
    // free: ohne Vorlage trainiert und noch nicht als Workout übernommen. Ältere Einträge sind nur am Namen erkennbar.
    free: typeof s.free === "boolean" ? s.free : s.name === "Freies Workout",
    items: arr(s.items).map(i => ({
      ex: str(i.ex), name: str(i.name),
      // tw und tr sind die Werte aus der Vorlage. Früher gab es nur ein Ziel pro Übung (target).
      sets: arr(i.sets).map(x => {
        const tw = num(x.tw), tr = num(x.tr) ?? num(i.target);
        return { w: num(x.w), r: num(x.r), done: !!x.done, ...(tw != null && { tw }), ...(tr != null && { tr }), ...restOf(x, i),
          ...(num(x.rested) && { rested: x.rested }),
          ...(num(x.pause?.end) && num(x.pause.total) && { pause: { end: x.pause.end, total: x.pause.total } }) };
      })
    }))
  };
}
function cleanData(d) {
  if (!d || typeof d !== "object") d = {};
  return {
    plans: arr(d.plans).map(p => ({
      id: str(p.id) || uid(), name: str(p.name), updated: num(p.updated) || 0,
      items: arr(p.items).map(i => ({ ex: str(i.ex), sets: planSets(i) }))
    })),
    sessions: arr(d.sessions).map(cleanSession),
    custom: arr(d.custom).filter(c => str(c.id) && str(c.name)).map(c => ({
      id: str(c.id), name: str(c.name), cat: CATEGORIES.includes(c.cat) ? c.cat : c.cat === "Unterarme" ? "Bizeps" : "Beine",
      gear: str(c.gear) || "Eigene Übung", type: Object.hasOwn(TYPES, c.type) ? c.type : "kg", tags: "eigene", custom: true
    })),
    active: d.active && typeof d.active === "object" ? cleanSession(d.active) : null,
    backup: num(d.backup)
  };
}
function load() {
  const raw = localStorage.getItem(KEY);
  try { return cleanData(JSON.parse(raw)); }
  catch {
    localStorage.setItem(KEY + ".defekt", raw);
    return cleanData({});
  }
}
let db = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch { toast("Speichern fehlgeschlagen. Bitte unter „Daten“ eine Sicherung erstellen."); return false; }
}

const allExercises = () => [...BUILTIN_EXERCISES, ...db.custom].sort((a, b) => a.name.localeCompare(b.name, "de"));
function exercise(id, fallback) {
  return BUILTIN_EXERCISES.find(e => e.id === id) || db.custom.find(e => e.id === id)
    || { id, name: fallback || "Gelöschte Übung", cat: "", gear: "", type: "kg", missing: true };
}
const sorted = () => [...db.sessions].sort((a, b) => b.start - a.start);
const hasData = (s, type) => s.r > 0 || (type === "cardio" && s.w > 0);
const validSets = item => item.sets.filter(s => hasData(s, exercise(item.ex).type));
const setCount = s => s.items.reduce((n, i) => n + validSets(i).length, 0);
// Ohne Werte abgehakte Sätze gehören zum Workout, zählen aber in keiner Statistik.
const keptSets = item => item.sets.filter(s => s.done || hasData(s, exercise(item.ex).type));
const keptCount = s => s.items.reduce((n, i) => n + keptSets(i).length, 0);
// Bei unterstützten Übungen ist das eingestellte Gewicht eine Hilfe und kein bewegtes Gewicht. Weniger ist dort besser.
const assisted = id => id.startsWith("unterstuetzte-");
const volume = s => s.items.reduce((sum, i) => {
  if (assisted(i.ex)) return sum;
  const type = exercise(i.ex).type;
  return type === "kg" || type === "bw" ? sum + validSets(i).reduce((v, x) => v + (x.w || 0) * x.r, 0) : sum;
}, 0);
function setText(s, type) {
  if (type === "cardio") return [s.w ? fmt(s.w) + " km" : "", s.r ? fmt(s.r) + " Min." : ""].filter(Boolean).join(" in ");
  const unit = type === "time" ? " Sek." : "";
  if (type === "kg") return `${s.w == null ? "?" : fmt(s.w)} kg × ${fmt(s.r)}`;
  return (s.w ? `+${fmt(s.w)} kg × ` : "") + fmt(s.r) + (unit || " Wdh.");
}
const duration = s => {
  const m = Math.max(1, Math.round(((s.end || Date.now()) - s.start) / 60000));
  return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`;
};
function historyOf(id, before = Infinity) {
  return sorted().filter(s => s.start < before).map(s => ({ session: s, sets: s.items.filter(i => i.ex === id).flatMap(validSets) })).filter(h => h.sets.length);
}
function metric(id, hist) {
  const type = exercise(id).type;
  const distance = type === "cardio" && hist.some(h => h.sets.some(s => s.w > 0));
  const key = type === "kg" || distance ? "w" : "r";
  if (assisted(id)) return { key, low: true, unit: "kg", title: "Geringste Unterstützung" };
  return {
    key, unit: { kg: "kg", bw: "Wdh.", time: "Sek.", cardio: distance ? "km" : "Min." }[type],
    title: { kg: "Schwerstes Gewicht", bw: "Meiste Wiederholungen in einem Satz", time: "Längste Zeit in einem Satz", cardio: distance ? "Längste Strecke" : "Längste Zeit" }[type]
  };
}

/* ---------- Diagramme ---------- */
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 10].map(x => x * p).find(x => x >= v);
}
const chartWidth = () => Math.max(280, Math.min(main.clientWidth - 66, matchMedia("(min-width: 760px)").matches ? 900 : 720));
function chart(points, unit, kind) {
  const W = chartWidth(), H = 200, L = 52, R = 14, T = 24, B = 26;
  const values = points.map(p => p.v), max = niceMax(Math.max(...values));
  const y = v => T + (H - T - B) * (1 - v / max);
  const step = (W - L - R) / points.length, x = i => L + step * (i + .5);
  const every = Math.ceil(points.length / Math.max(2, Math.floor((W - L - R) / 52)));
  const last = points.length - 1;
  let out = [0, max / 2, max].map(v => `<path class="gridline" d="M${L} ${y(v)}H${W - R}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join("");
  out += points.map((p, i) => (last - i) % every ? "" : `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${shortDay(p.t)}</text>`).join("");
  if (kind === "bar") {
    const bw = Math.min(28, step - 4 > 2 ? step - 4 : 2);
    out += points.map((p, i) => {
      const h = y(0) - y(p.v), r = Math.min(4, h, bw / 2), l = x(i) - bw / 2;
      return h > 0 ? `<path class="bar" d="M${l} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : "";
    }).join("");
  } else {
    out += `<path class="linepath" d="${points.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p.v)}`).join("")}"/>`;
    out += points.map((p, i) => step < 12 && i !== last ? "" : `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="5"/>`).join("");
  }
  const below = kind === "line" && last > 0 && points[last - 1].v > points[last].v && y(points[last].v) + 22 < y(0);
  out += `<text class="val" x="${Math.min(x(last), W - 24)}" y="${y(points[last].v) + (below ? 20 : -10)}" text-anchor="middle">${fmt(points[last].v, 1)}</text>`;
  out += points.map((p, i) => `<rect class="hit" x="${L + step * i}" y="0" width="${step}" height="${H - B}" data-tip="${esc(`${day(p.t)}${p.name ? ", " + p.name : ""}: ${fmt(p.v, 1)} ${unit}`)}"/>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagramm in ${esc(unit)}, neuester Wert ${fmt(points[last].v, 1)}">${out}</svg>`;
}
function progressChart(id) {
  const hist = historyOf(id), m = metric(id, hist);
  const points = hist.map(h => ({ t: h.session.start, sets: m.low ? h.sets.filter(s => s.w != null) : h.sets })).filter(h => h.sets.length).slice(0, 30).reverse()
    .map(h => ({ t: h.t, v: Math[m.low ? "min" : "max"](...h.sets.map(s => s[m.key] || 0)) }));
  return `<h3>${m.title} (${m.unit})</h3>${points.length ? chart(points, m.unit, "line") : `<p class="muted">Noch keine Einträge.</p>`}`;
}

/* ---------- Körperbilder ---------- */
const MUSCLES = {
  front: {
    neck: "M102 58L108 60C112 70 124 74 134 77C124 80 112 78 102 80Z",
    chest: "M102 84C112 79 128 79 137 87C141 99 136 112 124 116C114 118 105 114 102 109Z",
    shoulders: "M140 79C153 80 161 91 160 106C153 107 146 102 142 95C139 90 138 84 140 79Z",
    biceps: "M144 105C150 109 156 110 161 110C165 122 167 133 165 142C160 146 155 144 152 139C147 128 144 117 144 105Z",
    forearms: "M155 149C160 146 166 146 168 150C174 164 176 178 176 194L168 197C161 182 156 166 155 149Z",
    abs: "M102 121H115Q117 121 117 123V133Q117 135 115 135H102ZM102 138H115Q117 138 117 140V150Q117 152 115 152H102ZM102 155H115Q117 155 117 157V167Q117 169 115 169H102ZM102 172H117C117 188 111 202 102 212ZM120 120C127 119 133 117 135 115C134 134 126 150 126 170C127 182 130 192 132 202L114 209C119 198 120 186 120 172Z",
    quads: "M104 226C112 220 126 214 135 213C140 236 138 262 130 288C122 294 114 294 110 288C105 268 103 246 104 226Z",
    calves: "M111 302C117 298 126 298 132 302C136 318 132 342 126 366H117C111 344 108 322 111 302Z"
  },
  back: {
    traps: "M102 58L108 60C112 70 124 74 136 78C124 92 112 104 102 130Z",
    lats: "M139 97C139 118 134 140 126 158C118 164 109 169 102 172V139C110 116 124 100 139 97Z",
    lower: "M102 176C110 173 119 168 126 163C126 174 129 184 132 195C120 194 110 196 102 201Z",
    shoulders: "M140 79C153 80 161 91 160 106C153 107 146 102 142 95C139 90 138 84 140 79Z",
    triceps: "M144 105C150 109 156 110 161 110C165 122 167 133 165 142C160 146 155 144 152 139C147 128 144 117 144 105Z",
    forearms: "M155 149C160 146 166 146 168 150C174 164 176 178 176 194L168 197C161 182 156 166 155 149Z",
    glutes: "M102 206C114 198 128 197 135 207C140 224 134 238 120 241C110 242 103 237 102 231Z",
    hams: "M104 245C114 248 127 246 137 236C139 256 136 274 130 290C122 294 114 294 110 290C105 272 104 258 104 245Z",
    calves: "M111 301C118 305 126 304 132 298C137 316 134 332 126 348C120 352 116 350 114 344C109 328 108 314 111 301Z"
  }
};
const SILHOUETTE = "M100 44H109L110 61C116 70 130 73 142 76C156 78 163 90 163 105C167 120 170 132 170 146C176 160 179 178 179 196C183 204 183 216 178 223C171 225 166 214 166 204L165 198C159 182 153 166 152 150C147 138 143 124 140 112C138 134 129 152 129 170C129 185 135 195 138 210C143 234 142 262 134 292C139 312 136 340 129 370L131 383C138 389 136 394 128 394H114C112 388 114 380 114 370C107 345 105 320 108 296C103 270 101 245 100 224Z";
// Nur Hüfte und Beine, damit im Bein-Ausschnitt keine Hände zu sehen sind.
const LEGS = "M100 170H129" + SILHOUETTE.slice(SILHOUETTE.indexOf("C129 185"));
const PICTURES = {
  "Rücken": ["back", ["traps", "lats", "lower"], "4 6 192 192"],
  "Brust": ["front", ["chest"], "4 6 192 192"],
  "Schultern": ["front", ["shoulders"], "4 6 192 192"],
  "Bizeps": ["front", ["biceps"], "4 34 192 192"],
  "Trizeps": ["back", ["triceps"], "4 34 192 192"],
  "Bauch": ["front", ["abs"], "4 44 192 192"],
  "Beine": ["front", ["quads", "calves"], "0 200 200 200", LEGS]
};
const DRAWINGS = {
  add: `<path class="p-line" d="M100 62v76M62 100h76"/>`,
  play: `<path class="p-on" d="M74 58Q74 48 83 53L146 92Q154 100 146 108L83 147Q74 152 74 142Z"/>`,
  all: `<g transform="rotate(-40 100 100)"><rect class="p-body" x="60" y="93" width="80" height="14" rx="4"/><path class="p-on" d="M46 58h14q5 0 5 5v74q0 5-5 5H46q-5 0-5-5V63q0-5 5-5zM140 58h14q5 0 5 5v74q0 5-5 5h-14q-5 0-5-5V63q0-5 5-5z"/><path class="p-body" d="M27 74h6q5 0 5 5v42q0 5-5 5h-6q-5 0-5-5V79q0-5 5-5zM167 74h6q5 0 5 5v42q0 5-5 5h-6q-5 0-5-5V79q0-5 5-5z"/></g>`,
  "Cardio": `<path class="p-on" d="M100 168C62 140 32 114 32 80C32 56 50 40 70 40C83 40 94 47 100 58C106 47 117 40 130 40C150 40 168 56 168 80C168 114 138 140 100 168Z"/><path class="p-pulse" d="M20 100H70L82 76L100 128L114 92L120 100H180"/>`,
  "Dehnen": `<g class="p-limb"><path d="M52 146L64 92"/><path class="p-limb-on" d="M56 148H160"/><path d="M160 148V128"/><path class="p-arm" d="M66 94L108 116L150 128"/></g><circle class="p-body" cx="82" cy="62" r="17"/>`
};
function picture(name) {
  if (DRAWINGS[name]) return `<svg class="pic" viewBox="0 0 200 200" aria-hidden="true">${DRAWINGS[name]}</svg>`;
  return bodyPicture(...PICTURES[name]);
}
function bodyPicture(side, on, box, shape = SILHOUETTE) {
  const half = `<path class="p-body" d="${shape}"/>` + Object.entries(MUSCLES[side]).map(([k, d]) => `<path class="${on.includes(k) ? "p-on" : "p-muscle"}" d="${d}"/>`).join("");
  return `<svg class="pic" viewBox="${box}" aria-hidden="true"><ellipse class="p-body" cx="100" cy="30" rx="16" ry="21"/><g>${half}</g><g transform="matrix(-1 0 0 1 200 0)">${half}</g></svg>`;
}
// Zeigt die Körperseite, zu der die meisten Übungen des Workouts gehören.
function planPicture(plan) {
  const all = plan.items.map(i => exercise(i.ex).cat), cats = all.filter(c => PICTURES[c]);
  if (!cats.length) return picture(DRAWINGS[all[0]] ? all[0] : "all");
  const back = cats.filter(c => PICTURES[c][0] === "back").length, side = back * 2 > cats.length ? "back" : "front";
  const shown = [...new Set(cats)].filter(c => PICTURES[c][0] === side);
  if (shown.length === 1) return picture(shown[0]);
  return bodyPicture(side, shown.flatMap(c => PICTURES[c][1]), shown.includes("Beine") ? "-100 4 396 396" : "4 20 192 192");
}

/* ---------- Übungsbilder ---------- */
const imageUrl = (name, size = "gross") => `images/figuren/${size}/${name}.webp`;
const guideOf = ex => GUIDE[ex.id] || { img: [], main: ex.cat ? [ex.cat] : [], also: [], text: "", steps: [], tips: [] };
const regions = ex => [...guideOf(ex).main, ...guideOf(ex).also].slice(0, 3).join(", ") || ex.gear;
const thumb = ex => {
  const [first] = guideOf(ex).img;
  return `<span class="thumb">${first ? `<img src="${imageUrl(first, "klein")}" alt="" width="320" height="320" loading="lazy" decoding="async">` : ex.cat ? picture(ex.cat) : ""}</span>`;
};
function demo(ex) {
  const { img } = guideOf(ex);
  if (!img.length) return ex.cat ? `<div class="demo">${picture(ex.cat)}</div><p class="muted center">${ex.custom ? "Eigene Übung, daher ohne Bild der Ausführung" : "Für diese Übung gibt es noch kein Bild der Ausführung"}</p>` : "";
  if (img.length === 1) return `<div class="demo"><img src="${imageUrl(img[0])}" alt="${esc(ex.name)}" width="1000" height="1000"></div>`;
  return `<button class="demo moving" data-act="pause" aria-label="Bewegung anhalten oder fortsetzen">${img.map((n, i) => `<img src="${imageUrl(n)}" alt="${esc(ex.name)}, ${i ? "Endposition" : "Startposition"}" width="1000" height="1000">`).join("")}</button>`;
}
function instructions(ex) {
  const g = guideOf(ex);
  if (!g.text) return "";
  const list = (tag, items) => `<${tag}>${items.map(t => `<li>${esc(t)}</li>`).join("")}</${tag}>`;
  return `<div class="guide">
    <section><h3>Beschreibung</h3><p>${esc(g.text)}</p></section>
    <section class="do"><h3>Ausführung</h3>${list("ol", g.steps)}</section>
    ${g.tips.length ? `<section class="watch"><h3>Darauf achten</h3>${list("ul", g.tips)}</section>` : ""}
    <section><h3>Trainierte Muskeln</h3><p>${[...g.main, ...g.also].join(", ")}</p></section></div>`;
}

/* ---------- Ansichten ---------- */
let range = 30, chosenExercise = "", listQuery = "", listCat = "", listHash = "#/exercises", cameFrom = "", sessionBack = "#/stats";
const TILE_ORDER = ["Rücken", "Brust", ...CATEGORIES.filter(c => c !== "Rücken" && c !== "Brust")];
const route = () => { const [, view = "training", id = ""] = location.hash.split("/"); return { view: view || "training", id: safeDecode(id) }; };
function safeDecode(s) { try { return decodeURIComponent(s); } catch { return ""; } }
const link = (view, id) => `#/${view}/${encodeURIComponent(id)}`;
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
const head = (title, right = "") => `<header class="head"><h1>${title}</h1>${right}</header>`;
const back = (href, text) => `<a class="back" href="${href}">‹ ${text}</a>`;
const dataLink = `<a class="btn bare" href="#/data">Daten</a>`;

const dots = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;

const RECENT_KEY = KEY + ".zuletzt-zu", recentClosed = () => localStorage.getItem(RECENT_KEY) === "1";

function viewTraining() {
  const recent = sorted().filter(s => s.free).slice(0, 4), closed = recentClosed();
  return head("Workouts")
    + (db.active ? `<a class="card live" href="#/workout"><span>${esc(db.active.name)} läuft seit ${duration(db.active)}</span><span>Weiter ›</span></a>` : "")
    + `<h2>Eigene Workouts</h2><div class="cats">
      <button class="cat-tile" data-act="new-plan">${picture("add")}<span>Workout erstellen</span></button>
      <button class="cat-tile" data-act="start">${picture("play")}<span>Ohne Vorlage starten</span></button>
      ${db.plans.map(p => `<div class="cat-tile plan-tile"><button class="plan-open" data-act="ask-start" data-id="${esc(p.id)}">${planPicture(p)}<span>${esc(p.name || "Neues Workout")}</span><span class="muted">${p.items.length ? `${p.items.length} ${p.items.length === 1 ? "Übung" : "Übungen"}` : "Noch keine Übungen"}</span></button>
        <button class="icon more" data-act="plan-menu" data-id="${esc(p.id)}" aria-haspopup="menu" aria-label="Optionen für ${esc(p.name || "Neues Workout")}">${dots}</button></div>`).join("")}</div>`
    + (recent.length ? `<h2 class="fold"><button data-act="toggle-recent" aria-expanded="${!closed}" aria-controls="recent">Zuletzt trainiert${sign("M5 9l7 7 7-7")}</button></h2>
      <div class="cats" id="recent" ${closed ? "hidden" : ""}>${recent.map(s => `<div class="cat-tile plan-tile"><a class="plan-open" href="${link("session", s.id)}">${planPicture(s)}<span>${esc(s.name)}</span><span class="muted">${day(s.start, { weekday: "short", day: "numeric", month: "short" })}</span></a>
        <button class="icon more" data-act="session-menu" data-id="${esc(s.id)}" aria-haspopup="menu" aria-label="Optionen für ${esc(s.name)} vom ${day(s.start)}">${dots}</button></div>`).join("")}</div>` : "");
}
const sessionList = list => `<ul class="list">${list.map(s => `<li><a class="item" href="${link("session", s.id)}"><span class="grow"><b>${esc(s.name)}</b><span class="muted">${day(s.start)}, ${keptCount(s)} ${keptCount(s) === 1 ? "Satz" : "Sätze"}</span></span><span class="muted">${volume(s) ? fmt(volume(s), 0) + " kg" : ""} ›</span></a></li>`).join("")}</ul>`;

let planId = "", planAt = 0, sortedAt = 0;
const setRow = (cells, name, tag = "div", attrs = "") => `<${tag} class="set-row ${cells.cls || ""}" ${attrs}><span class="set-no">${cells.no}</span>${cells.id ? `<a class="set-name" href="${link("exercise", cells.id)}"><span>${name}</span></a>` : `<span class="set-name"><span>${name}</span></span>`}${cells.rest}</${tag}>`;
const setHead = (t, cls = "") => `<div class="set-row set-head ${cls}"><span>Satz</span><span>Name</span><span>${t.w}</span><span>${t.r}</span></div>`;
const addRow = (sets, name, act, i, next) => sets.length < 20 ? setRow({ cls: "set-add", no: sets.length + 1, rest: ["w", "r"].map(f => `<span data-next="${f}">${inputNum(next[f]) || "–"}</span>`).join("") + `<span class="set-plus">${plus}</span>` }, name, "button", `data-act="${act}" data-i="${i}" aria-label="Satz hinzufügen"`) : "";
const clock = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const elapsed = s => clock(Math.max(0, Math.floor((Date.now() - s.start) / 1000))).padStart(5, "0");
const restText = sec => sec ? clock(sec) : "Aus";
function restCell(set, i, k, live) {
  const running = live && set.pause?.end > Date.now();
  return `<div class="set-rest${set.rested ? " rested" : ""}${running ? " running" : ""}"><input data-rest data-i="${i}" data-k="${k}" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${restText(set.rest)}" aria-label="Pause nach Satz ${k + 1}, Minuten und Sekunden">${live ? `<button class="run" data-act="pause-done" aria-label="Pause abkürzen">${tick}</button><b class="run" role="timer"></b><span class="run fill" aria-hidden="true"><span><b></b></span></span><b class="over">${clock(set.rested || 0)}</b><span class="over" role="img" aria-label="Pause geschafft">${tick}</span>` : ""}</div>`;
}
// Die erste Ziffer ist die Minute: 2 wird 2:00, 230 wird 2:30, 1000 wird 10:00.
const typedDigits = el => el.value.replace(/\D/g, "").slice(0, 4);
function parseRest(d) {
  const at = d.length === 4 ? 2 : 1;
  return Math.min(REST_MAX, d.slice(0, at) * 60 + +d.slice(at).padEnd(2, "0"));
}
function typeRest(el) {
  const d = typedDigits(el), at = d.length === 4 ? 2 : 1;
  el.value = d.length > 1 ? `${d.slice(0, at)}:${d.slice(at)}` : d;
}
function commitRest(el) {
  const { i, k } = el.dataset, d = typedDigits(el), set = target()?.items[+i]?.sets[+k];
  if (!set) return;
  if (d) setRest(+i, +k, parseRest(d));
  el.value = restText(set.rest);
}
// Folgende Sätze mit derselben Pause ändern sich mit, so reicht eine Eingabe im ersten Satz.
function setRest(i, k, sec) {
  const t = target(), { sets } = t.items[i], old = sets[k].rest || 0, { pause } = sets[k];
  for (let n = k; n < sets.length && (sets[n].rest || 0) === old; n++) {
    if (sec) sets[n].rest = sec; else delete sets[n].rest;
    const el = $(`[data-rest][data-i="${i}"][data-k="${n}"]`);
    if (el) el.value = restText(sec);
  }
  if (pause && sec) { pause.end += (sec - pause.total) * 1000; pause.total = sec; } else delete sets[k].pause;
  changed(t, false); pauseTick();
}
// Läuft eine Pause, füllt sich die Leiste unter dem abgehakten Satz.
function runningPause() {
  for (const [i, it] of (db.active?.items || []).entries()) for (const [k, set] of it.sets.entries()) if (set.pause) return { set, i, k };
}
function endPause() { const run = runningPause(); if (run) delete run.set.pause; }
const restCellOf = run => route().view === "workout" && $(`[data-rest][data-i="${run.i}"][data-k="${run.k}"]`)?.parentElement;
// Der Balken und die dunkle Zeit darauf laufen gegeneinander, so bleibt die Zeit stehen. Der Browser bewegt beide selbst, daher ohne Ruckeln.
function runFill(cell, { end, total }) {
  const now = total * 1000 - (end - Date.now()), key = `${end}/${total}`;
  if (cell.dataset.fill !== key) {
    cell.dataset.fill = key;
    cell.fill?.forEach(a => a.cancel());
    const bar = cell.querySelector(".fill");
    cell.fill = [[bar, -100], [bar.firstChild, 100]].map(([el, x]) => el.animate({ transform: [`translateX(${x}%)`, "translateX(0)"] }, { duration: total * 1000, fill: "both" }));
  }
  if (Math.abs((cell.fill[0].currentTime ?? -1e9) - now) > 250) cell.fill.forEach(a => { a.currentTime = Math.max(0, now); });
}
function confirmPause(run) {
  const { set } = run, cell = restCellOf(run);
  set.rested = set.pause.total; delete set.pause;
  if (cell) { cell.querySelector("b.over").textContent = clock(set.rested); cell.classList.add("rested"); }
}
function pauseTick() {
  const run = runningPause(), cell = run && restCellOf(run);
  let running = null;
  if (run) {
    const { pause } = run.set, left = (pause.end - Date.now()) / 1000;
    if (left <= 0) {
      confirmPause(run); save(); toast("Pause vorbei");
    } else if (cell) {
      running = cell;
      cell.querySelectorAll("b:not(.over)").forEach(b => { b.textContent = clock(Math.ceil(left)); });
      cell.classList.add("running");
      runFill(cell, pause);
    }
  }
  document.querySelectorAll(".set-rest.running").forEach(el => el !== running && el.classList.remove("running"));
}
function planPage(it, i) {
  const ex = exercise(it.ex), t = TYPES[ex.type], name = esc(ex.name), ph = placeholders(it);
  return setHead(t) + it.sets.map((x, k) => setRow({ id: ex.id, no: k + 1, rest: ["w", "r"].map(f => `<input inputmode="decimal" autocomplete="off" data-plan-set="${k}" data-i="${i}" data-f="${f}" value="${inputNum(x[f])}" placeholder="${inputNum(ph[k][f]) || "–"}" aria-label="${name}, Satz ${k + 1}, ${t[f]}">`).join("")
      + `<button class="set-del" data-act="plan-del-set" data-i="${i}" data-k="${k}" aria-label="Satz ${k + 1} löschen">${cross}</button>`, cls: "timed" }, name) + restCell(x, i, k)).join("")
    + addRow(it.sets, name, "plan-add-set", i, nextPlanSet(it))
    + `<button class="btn danger full" data-act="remove-item" data-i="${i}">Übung entfernen</button>`;
}
// Werte, die ein weiterer Satz vorschlägt.
function nextSet(it, start) {
  const end = it.sets.at(-1), ph = placeholders({ ...it, sets: [...it.sets, {}] }, start), now = ph.at(-2), same = historyOf(it.ex, start)[0]?.sets[it.sets.length];
  const value = f => same?.[f] ?? end?.[f] ?? now?.[f] ?? ph.at(-1)[f];
  return { w: value("w"), r: value("r") };
}
function nextPlanSet(it) {
  const end = it.sets.at(-1), next = nextSet(it);
  return { w: end?.w ?? next.w, r: end?.r ?? next.r };
}
function livePage(it, i, start) {
  const ex = exercise(it.ex, it.name), t = TYPES[ex.type], name = esc(ex.name), ph = placeholders(it, start), last = historyOf(it.ex, start)[0];
  return setHead(t) + it.sets.map((x, k) => setRow({ id: ex.id, cls: x.done ? "timed done" : "timed", no: k + 1, rest: ["w", "r"].map(f => `<input inputmode="decimal" autocomplete="off" data-set="${k}" data-i="${i}" data-f="${f}" value="${inputNum(x[f])}" placeholder="${inputNum(ph[k][f]) || "–"}" aria-label="${name}, Satz ${k + 1}, ${t[f]}">`).join("")
      + `<button class="set-check check" data-act="check" data-i="${i}" data-k="${k}" aria-pressed="${x.done}" aria-label="Satz ${k + 1} fertig">${tick}</button>` }, name) + restCell(x, i, k, true)).join("")
    + addRow(it.sets, name, "add-set", i, nextSet(it, start))
    + (last ? `<p class="muted center">Letztes Mal: ${last.sets.map(x => setText(x, ex.type)).join(", ")}</p>` : "")
    + `<div class="row live-tools"><button class="btn danger grow" data-act="remove-item" data-i="${i}">Übung entfernen</button></div>`;
}
const itemDone = it => it.sets.length > 0 && it.sets.every(x => x.done);
const carousel = (items, page, edit = true) => `<div class="plan-top"><div class="strip-frame"><div class="strip">${items.map((it, i) => { const ex = exercise(it.ex, it.name); return `<button class="${edit && itemDone(it) ? "all-done" : ""}" data-act="show-item" data-i="${i}" aria-label="${esc(ex.name)}">${thumb(ex)}<span class="badge">${tick}</span></button>`; }).join("")}</div>${edit ? `<button class="strip-add" data-act="pick" aria-label="Übungen hinzufügen">${plus}</button>` : ""}</div></div>
    <div class="plan-pages">${items.map((it, i) => `<section class="plan-page" aria-label="${esc(exercise(it.ex, it.name).name)}">${page(it, i)}</section>`).join("") || `<section class="plan-page"></section>`}</div>`;
const nameInput = p => `<input class="title-input grow" data-plan-name value="${esc(p.name)}" placeholder="Name eingeben" aria-label="Name des Workouts" maxlength="60" autocomplete="off" enterkeyhint="done">`;
function viewCreate(id) {
  const p = db.plans.find(x => x.id === id);
  return p ? `<header class="row create-head"><button class="icon round" data-act="cancel-plan" data-id="${esc(p.id)}" aria-label="Abbrechen">${cross}</button><h1>Neues Workout</h1><a class="icon round" href="#/training" aria-label="Fertig">${tick}</a></header>
    <div class="row create-name">${nameInput(p)}</div>
    <h2 class="strip-title">Übungen</h2>
    ${carousel(p.items, planPage)}` : notFound();
}
function showPlan(p) {
  $("#plan-body").innerHTML = `<div class="row plan-head">${nameInput(p)}<button class="icon round" data-act="close-plan" aria-label="Schließen">${cross}</button></div>
    <h2 class="strip-title">Übungen</h2>
    ${carousel(p.items, planPage)}`;
  if (!planDialog.open) planDialog.showModal();
}
function startCarousel(id, items, first, scrolled) {
  const same = planId === id;
  if (!same) { planId = id; planAt = first; }
  planAt = Math.max(0, Math.min(planAt, items.length - 1));
  const pages = $(".plan-pages");
  pages.scrollLeft = planAt * pages.clientWidth;
  if (same) pages.children[planAt].scrollTop = scrolled;
  markItem("instant");
  if ($(".strip-add")) sortable($(".strip"));
  pages.addEventListener("scroll", () => {
    const at = Math.round(pages.scrollLeft / pages.clientWidth);
    if (at !== planAt && pages.children[at]) { planAt = at; markItem("smooth"); }
  }, { passive: true });
}
// Bild gedrückt halten und an eine andere Stelle ziehen.
function sortable(strip) {
  let timer = 0, drag = null, startX = 0, startY = 0, x = 0;
  const buttons = [...strip.querySelectorAll("button")];
  const stop = () => {
    clearTimeout(timer);
    if (!drag) return;
    cancelAnimationFrame(drag.frame); drag = null;
    strip.classList.remove("sorting");
    buttons.forEach(b => { b.classList.remove("dragged"); b.style.transform = ""; });
  };
  const follow = () => {
    const box = strip.getBoundingClientRect(), { from, step, el } = drag;
    if (x < box.left + 36) strip.scrollLeft -= 6; else if (x > box.right - 36) strip.scrollLeft += 6;
    const limit = [-from * step, (buttons.length - 1 - from) * step];
    const dx = Math.max(limit[0], Math.min(limit[1], x - startX + strip.scrollLeft - drag.scroll));
    drag.to = from + Math.round(dx / step);
    el.style.transform = `translateX(${dx}px) scale(1.08)`;
    buttons.forEach((b, i) => {
      if (b !== el) b.style.transform = i > from && i <= drag.to ? `translateX(${-step}px)` : i < from && i >= drag.to ? `translateX(${step}px)` : "";
    });
    drag.frame = requestAnimationFrame(follow);
  };
  strip.addEventListener("pointerdown", e => {
    const el = e.target.closest("button");
    stop();
    if (!el || !e.isPrimary || e.button || buttons.length < 2) return;
    startX = x = e.clientX; startY = e.clientY;
    timer = setTimeout(() => {
      drag = { el, from: buttons.indexOf(el), to: buttons.indexOf(el), step: buttons[1].offsetLeft - buttons[0].offsetLeft, scroll: strip.scrollLeft };
      strip.setPointerCapture(e.pointerId);
      strip.classList.add("sorting"); el.classList.add("dragged");
      navigator.vibrate?.(15);
      follow();
    }, 350);
  });
  strip.addEventListener("pointermove", e => {
    x = e.clientX;
    if (!drag && Math.hypot(x - startX, e.clientY - startY) > 8) clearTimeout(timer);
  });
  strip.addEventListener("pointerup", () => {
    const done = drag;
    stop();
    if (!done) return;
    sortedAt = Date.now();
    if (done.to === done.from) return;
    const p = target(), active = p.items[planAt], left = strip.scrollLeft;
    p.items.splice(done.to, 0, ...p.items.splice(done.from, 1));
    planAt = p.items.indexOf(active);
    changed(p); $(".strip").scrollLeft = left;
  });
  strip.addEventListener("pointercancel", stop);
  strip.addEventListener("touchmove", e => { if (drag) e.preventDefault(); }, { passive: false });
  strip.addEventListener("contextmenu", e => e.preventDefault());
}
function markItem(behavior) {
  const strip = $(".strip"), all = strip.querySelectorAll("button"), on = all[planAt];
  all.forEach(b => b === on ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  if (on) strip.scrollTo({ left: on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2, behavior });
}

// Vorschlag je Satz: die Werte vom letzten Mal, sonst die Vorlage, sonst der Satz davor.
function placeholders(item, start) {
  const last = historyOf(item.ex, start)[0]?.sets || [];
  let before = {};
  return item.sets.map((set, i) => {
    const same = last[i], end = last.at(-1);
    const hint = f => same?.[f] ?? set["t" + f] ?? end?.[f] ?? before[f] ?? null, ph = { w: hint("w"), r: hint("r") };
    before = { w: set.w ?? ph.w, r: set.r ?? ph.r };
    return ph;
  });
}
function refreshHints(page, it, start, plan) {
  const ph = placeholders(it, start), next = plan ? nextPlanSet(it) : nextSet(it, start);
  page.querySelectorAll("input[data-f]").forEach(el => { el.placeholder = inputNum(ph[+(el.dataset.set ?? el.dataset.planSet)][el.dataset.f]) || "–"; });
  page.querySelectorAll("[data-next]").forEach(n => { n.textContent = inputNum(next[n.dataset.next]) || "–"; });
}
function refreshRow(row, t, i, s) {
  row.classList.toggle("done", s.done); row.querySelector(".check").setAttribute("aria-pressed", s.done);
  document.querySelectorAll(".strip button")[i].classList.toggle("all-done", itemDone(t.items[i]));
  refreshHints(row.parentElement, t.items[i], t.start);
}
function viewWorkout() {
  const s = db.active;
  if (!s) return back("#/training", "Workouts") + `<p>Gerade läuft kein Workout.</p>`;
  return `<header class="row live-head"><a class="icon" href="#/training" aria-label="Zurück zu Workouts">‹</a><div class="grow"><h1>${esc(s.name)}</h1><span class="muted" id="elapsed">${elapsed(s)}</span></div><button class="btn main" data-act="finish">Beenden</button></header>
    ${carousel(s.items, (it, i) => livePage(it, i, s.start))}
    <div class="dlg-foot row"><button class="btn danger full" data-act="discard">Workout verwerfen</button></div>`;
}
// Abgeschlossene Workouts sind nur zum Ansehen.
const doneItems = s => s.items.map(it => ({ ...it, sets: keptSets(it) })).filter(it => it.sets.length);
function donePage(it) {
  const ex = exercise(it.ex, it.name), t = TYPES[ex.type];
  return setHead(t, "view") + it.sets.map((x, k) => setRow({ id: ex.missing ? "" : ex.id, cls: "view", no: k + 1, rest: ["w", "r"].map(f => `<span class="set-value">${inputNum(x[f]) || "–"}</span>`).join("") }, esc(ex.name))).join("");
}
function viewSession(id) {
  const s = db.sessions.find(x => x.id === id);
  if (!s) return notFound();
  const n = keptCount(s), time = new Date(s.start).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  return `<header class="row live-head"><a class="icon" href="${sessionBack}" aria-label="Zurück">‹</a><div class="grow"><h1>${esc(s.name)}</h1><span class="muted">${day(s.start)}, ${time} Uhr<br>${duration(s)}, ${n} ${n === 1 ? "Satz" : "Sätze"}${volume(s) ? `, ${fmt(volume(s), 0)} kg` : ""}</span></div><button class="icon round more" data-act="session-menu" data-id="${esc(s.id)}" data-full aria-haspopup="menu" aria-label="Optionen">${dots}</button></header>
    ${carousel(doneItems(s), donePage, false)}`;
}

function viewStats() {
  const all = sorted();
  if (!all.length) return head("Statistik", dataLink) + `<section class="card"><h3>Noch keine Workouts</h3></section>`;
  const since = range ? Date.now() - range * 864e5 : 0;
  const list = all.filter(s => s.start >= since);
  const days = range || Math.max(7, (Date.now() - all.at(-1).start) / 864e5);
  const tiles = [["Workouts", fmt(list.length)], ["Pro Woche", fmt(list.length / days * 7, 1)], ["Sätze", fmt(list.reduce((n, s) => n + setCount(s), 0))], ["Bewegtes Gewicht", fmt(list.reduce((n, s) => n + volume(s), 0), 0) + " kg"]];
  const bars = list.slice(0, 12).reverse().map(s => ({ t: s.start, v: volume(s), name: s.name }));
  const used = [...new Set(all.flatMap(s => s.items.filter(i => validSets(i).length).map(i => i.ex)))];
  if (!used.includes(chosenExercise)) chosenExercise = used[0] || "";
  const names = Object.fromEntries(all.flatMap(s => s.items.map(i => [i.ex, exercise(i.ex, i.name).name])));
  return head("Statistik", dataLink)
    + `<div class="chips">${[[30, "30 Tage"], [90, "90 Tage"], [365, "1 Jahr"], [0, "Gesamt"]].map(([v, t]) => `<button class="chip" data-act="range" data-v="${v}" aria-pressed="${range === v}">${t}</button>`).join("")}</div>
    <div class="tiles">${tiles.map(([l, v]) => `<div class="card tile"><span class="muted">${l}</span><strong>${v}</strong></div>`).join("")}</div>
    ${bars.some(b => b.v) ? `<section class="card"><h3>Bewegtes Gewicht pro Workout (kg)</h3>${chart(bars, "kg", "bar")}</section>` : ""}
    <h2>Letzte Workouts</h2>${list.length ? sessionList(list.slice(0, 50)) : `<p class="muted">Keine Workouts in diesem Zeitraum.</p>`}
    ${list.length > 50 ? `<p class="muted">Angezeigt werden die neuesten 50 von ${list.length}.</p>` : ""}
    ${chosenExercise ? `<h2>Fortschritt pro Übung</h2><section class="card"><select class="field" data-progress aria-label="Übung auswählen">${used.sort((a, b) => names[a].localeCompare(names[b], "de")).map(id => `<option value="${esc(id)}" ${id === chosenExercise ? "selected" : ""}>${esc(names[id])}</option>`).join("")}</select><div class="actions">${progressChart(chosenExercise)}</div></section>` : ""}`;
}

function filterExercises(q, cat) {
  const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = q.normalize("NFC").split(/\s+/).filter(Boolean);
  return allExercises().filter(e => {
    if (cat && e.cat !== cat && e.also !== cat) return false;
    const text = `${e.name} ${e.cat} ${e.also || ""} ${e.gear} ${e.tags}`, a = normalize(text), b = plain(text);
    return words.every(w => a.includes(normalize(w)) || b.includes(plain(w)));
  });
}
const clearButton = `<button type="button" class="clear" data-act="clear-search" aria-label="Suche leeren">${cross}</button>`;
const initial = name => name.trim().normalize("NFD")[0].toUpperCase();
function exerciseList(q, cat, picked) {
  const found = filterExercises(q, cat);
  if (!found.length) return `<p>Keine Übung gefunden.</p><button class="btn" data-act="new-ex">Eigene Übung anlegen</button>`;
  return (cat ? [cat] : CATEGORIES).map(c => {
    const group = cat ? found : found.filter(e => e.cat === c);
    let last = "";
    return group.length ? `<h2 class="cat${cat === c ? " sr" : ""}">${c} <span class="muted">${group.length}</span></h2><ul class="list ex-list">${group.map(e => {
      const text = `${thumb(e)}<span class="grow"><b>${esc(e.name)}</b><span class="muted">${esc(regions(e))}</span></span>`;
      const first = initial(e.name), letter = q.trim() || first === last ? "" : `<li class="letter">${esc(first)}</li>`;
      last = first;
      return `${letter}<li>${picked ? `<button class="item" data-act="toggle" data-id="${esc(e.id)}" aria-pressed="${picked.includes(e.id)}">${text}<span class="mark">${picked.includes(e.id) ? tick : plus}</span></button>` : `<a class="item" href="${link("exercise", e.id)}">${text}<span class="muted">›</span></a>`}</li>`;
    }).join("")}</ul>` : "";
  }).join("");
}
const categoryTiles = picking => {
  const tile = (c, name, key) => { const inner = `${picture(key)}<span>${name}</span>`; return picking ? `<button class="cat-tile" data-act="pick-cat" data-pick="${c}">${inner}</button>` : `<a class="cat-tile" href="${link("category", c)}">${inner}</a>`; };
  return `<div class="cats">
  <button class="cat-tile" data-act="new-ex">${picture("add")}<span>Eigene Übung</span></button>
  ${tile("alle", "Alle Übungen", "all")}
  ${TILE_ORDER.map(c => tile(c, c, c)).join("")}</div>`;
};
const listResults = () => route().view === "category" || listQuery.trim() ? exerciseList(listQuery, listCat) : categoryTiles();
function openList(hash, cat) {
  if (listHash !== hash) listQuery = "";
  listHash = hash; listCat = cat;
  return `<div class="search"><div class="clearable"><input class="field" type="search" data-search value="${esc(listQuery)}" placeholder="${cat ? `In ${cat} suchen` : "Name, Muskel oder Gerät suchen"}" aria-label="Übungen suchen" autocomplete="off">${clearButton}</div></div><div id="results">${listResults()}</div>`;
}
const viewExercises = () => head("Übungen") + openList("#/exercises", "");
function viewCategory(id) {
  if (id !== "alle" && !CATEGORIES.includes(id)) return notFound();
  const cat = id === "alle" ? "" : id;
  return `<header class="bar"><a class="icon" href="#/exercises" aria-label="Zurück zu Übungen">‹</a><h1>${cat || "Alle Übungen"}</h1><button class="icon" data-act="new-ex" aria-label="Eigene Übung anlegen">${plus}</button></header>` + openList(link("category", id), cat);
}
let tabId = "", tabAt = 0;
function viewExercise(id) {
  const hist = historyOf(id), named = db.sessions.flatMap(s => s.items).find(i => i.ex === id);
  const ex = exercise(id, named?.name);
  if (ex.missing && !named) return notFound();
  const m = metric(id, hist), value = s => m.low ? -(s.w ?? Infinity) : s[m.key] || 0;
  const best = hist.flatMap(h => h.sets).reduce((a, b) => !a || value(b) > value(a) || (value(b) === value(a) && b.r > a.r) ? b : a, null);
  if (tabId !== id) { tabId = id; tabAt = 0; }
  const tabs = [["Übersicht", `<div class="split"><div>${demo(ex)}<p class="muted center">${esc([ex.cat, ex.gear].filter(Boolean).join(", "))}</p></div>${instructions(ex)}</div>${ex.custom ? `<button class="btn danger full actions" data-act="delete-ex">Eigene Übung löschen</button>` : ""}`],
    ["Statistik", best ? `<section class="card tile"><span class="muted">Bestwert</span><strong>${setText(best, ex.type)}</strong></section><section class="card actions">${progressChart(id)}</section>` : `<p class="muted">Noch keine Einträge.</p>`],
    ["Verlauf", hist.length ? `<ul class="list">${hist.slice(0, 50).map(h => `<li><a class="item" href="${link("session", h.session.id)}"><span class="grow"><b>${day(h.session.start)}</b><span class="muted">${h.sets.map(s => setText(s, ex.type)).join(", ")}</span></span><span class="muted">›</span></a></li>`).join("")}</ul>` : `<p class="muted">Noch keine Einträge.</p>`]];
  return `<header class="bar"><a class="icon back-arrow" href="${cameFrom || listHash}" aria-label="Zurück">‹</a><h1>${esc(ex.name)}</h1></header>`
    + `<div class="tabs">${tabs.map(([n], i) => `<button data-act="ex-tab" data-i="${i}" aria-pressed="${i === tabAt}">${n}</button>`).join("")}</div>${tabs[tabAt][1]}`;
}
function viewData() {
  return back("#/stats", "Statistik") + head("Daten") + `<div class="grid"><section class="card"><h3>Sicherung erstellen</h3><p class="muted">Deine Daten liegen nur auf diesem Gerät.</p><p class="muted">Letzte Sicherung: ${db.backup ? day(db.backup) : "noch keine"}</p><button class="btn main full actions" data-act="export">Sicherung speichern</button></section>
    <section class="card"><h3>Sicherung einlesen</h3><p class="muted">Vorhandene Einträge bleiben erhalten. Gibt es einen Eintrag doppelt, gilt die neuere Fassung.</p><label class="btn full actions">Datei auswählen<input type="file" accept=".json,application/json" data-import hidden></label></section></div>
    <p class="muted">${db.sessions.length} Workouts eingetragen, ${db.plans.length} Vorlagen, ${db.custom.length} eigene Übungen.</p><p class="muted">Figuren nach <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener">Workout Guide von Bryl Lim</a> und <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, Lizenz <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Die Zeichnungen wurden für diese App eingefärbt und angepasst, die Figuren stehen unter derselben Lizenz.</p><p class="muted">Muskelangaben und Grundlage der Anleitungen: <a href="https://repdb.co" target="_blank" rel="noopener">Exercise data by RepDB (repdb.co)</a></p>`;
}
const notFound = () => back("#/training", "Workouts") + `<p>Dieser Eintrag existiert nicht mehr.</p>`;

const isPlanView = view => view === "plan" || view === "create";
function render() {
  const { view, id } = route(), found = db.plans.find(p => p.id === id), plan = view === "plan" && found, created = view === "create" && found;
  const views = { training: viewTraining, plan: plan ? viewTraining : notFound, create: viewCreate, workout: viewWorkout, session: viewSession, stats: viewStats, exercises: viewExercises, category: viewCategory, exercise: viewExercise, data: viewData };
  const scrolled = document.querySelectorAll(".plan-page")[planAt]?.scrollTop || 0, live = view === "workout" && db.active, session = view === "session" && db.sessions.find(s => s.id === id);
  main.classList.toggle("live-page", !!(live || created || session));
  main.innerHTML = (Object.hasOwn(views, view) ? views[view] : viewTraining)(id);
  tip.hidden = true;
  if (view !== "exercise" && view !== "session") tabId = "";
  if (plan) showPlan(plan);
  else { if (planDialog.open) planDialog.close(); $("#plan-body").innerHTML = ""; }
  if (plan || created) startCarousel(found.id, found.items, 0, scrolled);
  if (live) startCarousel(live.id, live.items, live.items.findIndex(it => !itemDone(it)), scrolled);
  if (session) startCarousel(session.id, doneItems(session), 0, scrolled);
  pauseTick();
  if (view === "training") planId = "";
  const tab = { stats: "stats", session: "stats", data: "stats", exercises: "exercises", category: "exercises", exercise: "exercises" }[view] || "training";
  document.querySelectorAll("nav a").forEach(a => a.getAttribute("href") === "#/" + tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
}

/* ---------- Dialoge ---------- */
// Ohne focus() markiert der Browser beim Öffnen den ersten Knopf.
function openDialog(d) { if (!d.open) d.showModal(); d.focus(); }
let picker = null;
function openPicker(state) {
  picker = state || { q: "", cat: "", picked: [] };
  const { cat } = picker;
  dialog.innerHTML = `<div class="dlg-head">${cat
    ? `<header class="bar"><button class="icon" data-act="pick-cat" data-pick="" aria-label="Zurück zu den Kategorien">‹</button><h1>${cat === "alle" ? "Alle Übungen" : cat}</h1><button class="icon" data-act="new-ex" aria-label="Eigene Übung anlegen">${plus}</button></header>`
    : `<div class="row"><h2 class="grow" style="margin:0">Übungen hinzufügen</h2><button class="icon" data-act="close" aria-label="Schließen">${cross}</button></div>`}
    <div class="clearable"><input class="field" type="search" data-picker-search value="${esc(picker.q)}" placeholder="${cat && cat !== "alle" ? `In ${cat} suchen` : "Name, Muskel oder Gerät suchen"}" aria-label="Übungen suchen" autocomplete="off">${clearButton}</div></div>
    <div class="dlg-body" id="presults"></div><div class="dlg-foot row"><button class="btn main grow" data-act="add-picked"></button></div>`;
  updatePicker();
  openDialog(dialog);
}
function updatePicker(keepList) {
  const { q, cat, picked } = picker, n = picked.length, b = $("[data-act=add-picked]");
  if (!keepList) $("#presults").innerHTML = cat || q.trim() ? exerciseList(q, cat === "alle" ? "" : cat, picked) : categoryTiles(true);
  b.disabled = !n;
  b.textContent = n ? `${n} ${n === 1 ? "Übung" : "Übungen"} hinzufügen` : "Hinzufügen";
}
function openNewExercise() {
  const name = picker ? picker.q : listQuery, cat = picker ? picker.cat : listCat;
  dialog.innerHTML = `<form class="dlg-body" data-new-ex><div class="row dlg-head" style="padding-left:0;padding-right:0"><h2 class="grow" style="margin:0">Eigene Übung</h2><button type="button" class="icon" data-act="close" aria-label="Schließen">${cross}</button></div>
    <label class="block">Name<input class="field" name="name" required maxlength="60" value="${esc(name)}"></label>
    <label class="block">Kategorie<select class="field" name="cat">${CATEGORIES.map(c => `<option ${c === cat ? "selected" : ""}>${c}</option>`).join("")}</select></label>
    <label class="block">Gerät<input class="field" name="gear" maxlength="40" placeholder="optional"></label>
    <label class="block">Was trägst du ein?<select class="field" name="type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join("")}</select></label>
    <button class="btn main full actions">Speichern</button></form>`;
  openDialog(dialog);
}
dialog.addEventListener("close", () => { picker = null; dialog.innerHTML = ""; });
planDialog.addEventListener("close", () => { if (route().view === "plan" && !planDialog.open) go("#/training"); });
planDialog.addEventListener("click", e => { if (e.target === planDialog) planDialog.close(); });
const toastBox = $("#toast");
// Eigene Abfrage statt confirm(), weil Browser confirm() unterdrücken können.
let answer = null;
function ask(title, text, yes, danger = true) {
  if (askDialog.open) return Promise.resolve(false);
  askDialog.innerHTML = `<h2>${esc(title)}</h2>${text ? `<p class="muted">${esc(text)}</p>` : ""}<div class="row"><button class="btn grow" data-act="ask-no">Abbrechen</button><button class="btn main grow ${danger ? "delete" : ""}" data-act="ask-yes">${yes}</button></div>`;
  openDialog(askDialog);
  return new Promise(resolve => { answer = resolve; });
}
function closeAsk(result) {
  const done = answer;
  answer = null;
  if (askDialog.open) askDialog.close();
  done?.(result);
}
function openMenu(b, html) {
  const r = b.getBoundingClientRect();
  menu.innerHTML = html;
  openDialog(menu);
  const below = r.bottom + menu.offsetHeight + 8 < innerHeight;
  menu.style.top = (below ? r.bottom : r.top - menu.offsetHeight) + "px";
  menu.style.left = Math.max(12, r.right - menu.offsetWidth - 6) + "px";
}
menu.addEventListener("close", () => { menu.innerHTML = ""; });
menu.addEventListener("click", e => { if (e.target === menu) menu.close(); });
askDialog.addEventListener("close", () => closeAsk(false));
askDialog.addEventListener("click", e => { if (e.target === askDialog) closeAsk(false); });
let toastTimer;
function toast(text) {
  const t = toastBox;
  t.textContent = text; t.classList.add("show");
  (dialog.open ? dialog : planDialog.open ? planDialog : document.body).append(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

/* ---------- Aktionen ---------- */
function target() {
  const { view, id } = route();
  if (view === "workout") return db.active;
  return isPlanView(view) ? db.plans.find(x => x.id === id) : undefined;
}
function changed(obj, rerender = true) { if (obj) obj.updated = Date.now(); save(); if (rerender) render(); }
async function removeSet(i, k) {
  const t = target(), { sets } = t.items[i];
  if (sets.length > 1) sets.splice(k, 1);
  else if (await ask("Übung entfernen?", "Das ist der letzte Satz dieser Übung.", "Entfernen")) t.items.splice(i, 1);
  else return false;
  changed(t);
  return true;
}
const newSets = n => Array.from({ length: n }, () => ({ w: null, r: null, done: false }));
const newItem = (id, sets) => ({ ex: id, name: exercise(id).name, sets });

const actions = {
  "new-plan"() {
    const p = { id: uid(), name: "", updated: Date.now(), items: [] };
    db.plans.push(p); save(); go(link("create", p.id));
  },
  async "cancel-plan"(b) {
    const plan = db.plans.find(p => p.id === b.dataset.id);
    if ((plan.name.trim() || plan.items.length) && !await ask("Workout verwerfen?", "Alle Eingaben gehen verloren.", "Verwerfen")) return;
    db.plans = db.plans.filter(p => p !== plan); save(); go("#/training");
  },
  "close-plan"() { planDialog.close(); },
  "ex-tab"(b) { tabAt = +b.dataset.i; render(); scrollTo(0, 0); },
  "show-item"(b) { if (Date.now() - sortedAt < 300) return; const pages = $(".plan-pages"); pages.scrollTo({ left: +b.dataset.i * pages.clientWidth, behavior: "smooth" }); },
  "plan-add-set"(b) { const p = target(), { sets } = p.items[+b.dataset.i]; sets.push({ ...sets.at(-1) }); changed(p); },
  "plan-del-set"(b) { removeSet(+b.dataset.i, +b.dataset.k); },
  "plan-menu"(b) {
    const id = esc(b.dataset.id);
    openMenu(b, `<button data-act="edit-plan" data-id="${id}">${pen}Bearbeiten</button><button class="no" data-act="delete-plan" data-id="${id}">${cross}Löschen</button>`);
  },
  "toggle-recent"(b) {
    const close = !$("#recent").hidden;
    $("#recent").hidden = close; b.setAttribute("aria-expanded", !close);
    try { localStorage.setItem(RECENT_KEY, close ? "1" : "0"); } catch {}
  },
  "session-menu"(b) {
    const id = esc(b.dataset.id);
    openMenu(b, `<button data-act="to-plan" data-id="${id}">${plus}Als Workout hinzufügen</button>` + ("full" in b.dataset ? `<button class="no" data-act="delete-session" data-id="${id}">${cross}Löschen</button>` : ""));
  },
  "edit-plan"(b) { menu.close(); go(link("plan", b.dataset.id)); },
  async "delete-plan"(b) {
    const plan = db.plans.find(p => p.id === b.dataset.id);
    menu.close();
    if (!await ask(`Workout „${plan.name || "Neues Workout"}“ löschen?`, "Deine bisherigen Trainingseinträge bleiben erhalten.", "Löschen")) return;
    db.plans = db.plans.filter(p => p !== plan); save(); go("#/training");
  },
  async "ask-start"(b) {
    const p = db.plans.find(x => x.id === b.dataset.id);
    if (!p.items.length) return go(link("plan", p.id));
    if (db.active || await ask(`Workout „${p.name || "Neues Workout"}“ starten?`, "", "Starten", false)) actions.start(b);
  },
  start(b) {
    if (db.active) { toast("Es läuft schon ein Workout. Beende es zuerst."); return go("#/workout"); }
    const p = db.plans.find(x => x.id === b.dataset.id), now = Date.now();
    db.active = { id: uid(), name: p ? p.name || "Workout" : "Freies Workout", start: now, end: null, updated: now, free: !p, items: p ? p.items.map(i => newItem(i.ex, i.sets.map(x => ({ w: null, r: null, done: false, tw: x.w, tr: x.r, ...restOf(x) })))) : [] };
    save(); go("#/workout");
  },
  async finish() {
    const s = db.active, total = s.items.reduce((n, i) => n + i.sets.length, 0), filled = keptCount(s);
    if (!filled) {
      if (!await ask("Workout beenden?", "Es ist nichts eingetragen, deshalb wird es nicht gespeichert.", "Beenden", false)) return;
      db.active = null; save(); toast("Workout beendet"); return go("#/training");
    }
    const open = total - filled;
    if (!await ask("Workout beenden?", open ? `${open} ${open === 1 ? "Satz ist" : "Sätze sind"} nicht ausgefüllt und ${open === 1 ? "wird" : "werden"} nicht gespeichert.` : "", "Beenden", false)) return;
    s.items.forEach(i => { i.sets = keptSets(i).map(x => ({ w: x.w, r: x.r, done: true, ...restOf(x) })); });
    s.items = s.items.filter(i => i.sets.length);
    s.end = s.updated = Date.now();
    db.sessions.push(s); db.active = null;
    if (!save()) { db.sessions.pop(); db.active = s; return; }
    toast("Workout gespeichert"); go(link("session", s.id));
  },
  async discard() {
    if (!await ask("Workout verwerfen?", "Alle Eingaben gehen verloren.", "Verwerfen")) return;
    db.active = null; save(); go("#/training");
  },
  async "delete-session"(b) {
    const { id } = b.dataset;
    menu.close();
    if (!await ask("Eintrag löschen?", "Das lässt sich nicht rückgängig machen.", "Löschen")) return;
    db.sessions = db.sessions.filter(s => s.id !== id); save(); go(sessionBack);
  },
  "to-plan"(b) {
    const s = db.sessions.find(x => x.id === b.dataset.id);
    menu.close();
    const p = { id: uid(), name: s.free ? "" : s.name, updated: Date.now(), items: s.items.map(i => ({ ex: i.ex, sets: planSets(i) })) };
    s.free = false; s.updated = Date.now();
    db.plans.push(p); save(); go(link("plan", p.id));
  },
  async "remove-item"(b) {
    const t = target(), it = t.items[+b.dataset.i];
    if (Array.isArray(it.sets) && it.sets.some(s => s.w != null || s.r != null) && !await ask("Übung entfernen?", "Alle eingetragenen Sätze dieser Übung werden gelöscht.", "Entfernen")) return;
    t.items.splice(+b.dataset.i, 1); changed(t);
  },
  "add-set"(b) { const t = target(), { sets } = t.items[+b.dataset.i], next = nextSet(t.items[+b.dataset.i], t.start); sets.push({ ...newSets(1)[0], tw: next.w, tr: next.r, ...(sets.length ? restOf(sets.at(-1)) : { rest: REST_NEW }) }); changed(t); },
  check(b) {
    if (Date.now() - swipedAt < 300) return;
    const t = target(), i = +b.dataset.i, k = +b.dataset.k, item = t.items[i], s = item.sets[k], type = exercise(item.ex).type;
    if (!s.done) {
      const ph = placeholders(item, t.start)[k], w = s.w ?? ph.w, r = s.r ?? ph.r;
      const missing = type === "cardio" ? (w > 0 || r > 0 ? "" : "r") : type === "kg" && w == null ? "w" : r > 0 ? "" : "r";
      if (missing && (w != null || r != null)) {
        $(`[data-set="${k}"][data-i="${i}"][data-f="${missing}"]`).focus();
        return toast(missing === "w" ? "Bitte Gewicht eintragen" : `Bitte ${TYPES[type].r} eintragen`);
      }
      s.w = w; s.r = r;
    }
    s.done = !s.done;
    const row = b.closest(".set-row");
    for (const f of ["w", "r"]) row.querySelector(`[data-f="${f}"]`).value = inputNum(s[f]);
    const run = runningPause();
    if (run?.set === s) endPause(); else if (run && s.done) confirmPause(run);
    delete s.rested; restCellOf({ i, k }).classList.remove("rested");
    if (s.done && s.rest && !t.items.every(itemDone)) s.pause = { end: Date.now() + s.rest * 1000, total: s.rest };
    changed(t, false); refreshRow(row, t, i, s); pauseTick();
  },
  "pause-done"() { const run = runningPause(); if (run) { confirmPause(run); save(); } pauseTick(); },
  pause(b) { b.classList.toggle("paused"); },
  pick() { openPicker(); },
  toggle(b) {
    const id = b.dataset.id, at = picker.picked.indexOf(id), on = at < 0;
    if (on) picker.picked.push(id); else picker.picked.splice(at, 1);
    b.setAttribute("aria-pressed", on); b.querySelector(".mark").innerHTML = on ? tick : plus;
    updatePicker(true);
  },
  "add-picked"() {
    const t = target(), plan = isPlanView(route().view);
    planAt = t.items.length;
    t.items.push(...picker.picked.map(id => {
      const n = exercise(id).type === "cardio" ? 1 : 3;
      return plan ? { ex: id, sets: planSets({ sets: n, rest: REST_NEW }) } : newItem(id, newSets(n).map(x => ({ ...x, rest: REST_NEW })));
    }));
    dialog.close(); changed(t);
  },
  close() { if (picker && $("#dialog form")) openPicker(picker); else dialog.close(); },
  "pick-cat"(b) { openPicker({ ...picker, q: "", cat: b.dataset.pick }); },
  "ask-yes"() { closeAsk(true); },
  "ask-no"() { closeAsk(false); },
  "clear-search"(b) {
    const el = b.previousElementSibling;
    el.value = ""; el.focus(); el.dispatchEvent(new Event("input", { bubbles: true }));
  },
  "new-ex": openNewExercise,
  async "delete-ex"() {
    const { id } = route();
    if (db.plans.some(p => p.items.some(i => i.ex === id)) || db.active?.items.some(i => i.ex === id) || db.sessions.some(s => s.items.some(i => i.ex === id)))
      return toast("Diese Übung wird in Workouts verwendet und kann nicht gelöscht werden.");
    if (!await ask("Eigene Übung löschen?", "", "Löschen")) return;
    db.custom = db.custom.filter(c => c.id !== id); save(); go(listHash);
  },
  range(b) { range = +b.dataset.v; render(); },
  async export() {
    const now = Date.now(), d = new Date(now), pad = n => String(n).padStart(2, "0");
    const name = `fitnez-sicherung-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
    const file = new File([JSON.stringify({ app: "fitnez2", ...db, backup: now })], name, { type: "application/json" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); }
      catch (e) { if (e.name === "AbortError") return; download(file); }
    } else download(file);
    db.backup = now; save(); if (route().view === "data") render();
  }
};
function download(file) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function importFile(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { return toast("Die Datei konnte nicht gelesen werden."); }
  if (data?.app !== "fitnez2") return toast("Das ist keine Fitnez-Sicherung.");
  const add = cleanData(data), before = db;
  const merge = (a, b) => {
    const map = new Map(a.map(x => [x.id, x]));
    b.forEach(x => { if (!map.has(x.id) || (x.updated || 0) > (map.get(x.id).updated || 0)) map.set(x.id, x); });
    return [...map.values()];
  };
  const sessions = merge(db.sessions, add.sessions);
  const active = [db.active, add.active].find(a => a && !sessions.some(s => s.id === a.id)) || null;
  db = { plans: merge(db.plans, add.plans), sessions, custom: merge(db.custom, add.custom), active, backup: db.backup };
  if (save()) toast("Sicherung eingelesen"); else db = before;
  render();
}
function parseInput(value) {
  const v = value.trim().replace(",", ".");
  return v && /^\d{0,6}(\.\d{0,3})?$/.test(v) && v !== "." ? Number(v) : null;
}

/* ---------- Ereignisse ---------- */
// Safari lässt den Cursor beim Antippen eines Knopfs im Feld, die Pause muss aber vorher übernommen sein.
function leaveRest(next) {
  const el = document.activeElement;
  if (el?.matches("[data-rest]") && el !== next) el.blur();
}
document.addEventListener("focusin", e => { const el = e.target; if (el.matches("[data-rest]")) { el.placeholder = el.value; el.value = ""; } });
document.addEventListener("focusout", e => { if (e.target.matches("[data-rest]")) commitRest(e.target); });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("[data-rest]")) e.target.blur(); });
document.addEventListener("click", e => {
  leaveRest(e.target);
  const b = e.target.closest("[data-act]");
  flash(e.target.closest("button, a, input, select, label.btn"));
  if (b && !b.disabled) actions[b.dataset.act](b);
});
// Hellt das angetippte Element kurz auf.
function flash(el) {
  if (!el || el.disabled) return;
  if (el.matches(".strip button, .strip-add, .demo, .back, .set-name, .fold button, .set-rest *")) return el.animate({ filter: ["brightness(1.25)", "brightness(1)"] }, 300);
  if (el.matches("nav a, .bare")) return el.animate({ filter: ["brightness(1.25)", "brightness(1)"] }, 300);
  const tile = el.matches(".plan-open") && el.closest(".plan-tile");
  for (const x of tile ? [tile, tile.querySelector(".more svg")] : [el]) x.animate({ boxShadow: ["inset 0 0 0 400px #ffffff24", "inset 0 0 0 400px #ffffff00"] }, 300);
}
// Den Haken nach links wischen löscht den Satz. Die Zeile wird dabei von rechts abgeschnitten.
let swipe = null, swipedAt = 0;
function swipeTo(d) {
  const { knob, row, max, width } = swipe, del = d > max * .7;
  knob.style.transform = `translateX(${-d}px)`;
  row.style.width = `${width - d}px`;
  if (del === swipe.del) return;
  swipe.del = del;
  row.classList.toggle("deleting", del);
  knob.innerHTML = del ? trash : tick;
}
document.addEventListener("pointerdown", e => {
  const knob = e.target.closest(".set-check");
  if (!knob || !e.isPrimary || e.button || swipe) return;
  const row = knob.closest(".set-row");
  swipe = { knob, row, id: e.pointerId, x: e.clientX, max: knob.getBoundingClientRect().left - row.getBoundingClientRect().left, width: row.offsetWidth, on: false, del: false };
});
document.addEventListener("pointermove", e => {
  if (!swipe || swipe.closing || e.pointerId !== swipe.id) return;
  const d = swipe.x - e.clientX;
  if (!swipe.on) {
    if (d < 8) return;
    swipe.on = true;
    leaveRest();
    swipe.knob.setPointerCapture(e.pointerId);
    // Feste Spalten, damit sich beim Schmalerwerden nichts verschiebt.
    swipe.row.style.gridTemplateColumns = getComputedStyle(swipe.row).gridTemplateColumns;
    swipe.row.classList.add("swiping");
  }
  swipeTo(Math.max(0, Math.min(swipe.max, d)));
});
for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, async e => {
  if (!swipe || swipe.closing || e.pointerId !== swipe.id) return;
  if (!swipe.on) { swipe = null; return; }
  const { knob, row, max } = swipe, del = swipe.del && type === "pointerup";
  swipedAt = Date.now();
  swipe.closing = true;
  row.classList.replace("swiping", "settling");
  swipeTo(del ? max : 0);
  await new Promise(ok => setTimeout(ok, 180));
  if (!del || !row.isConnected || !await removeSet(+knob.dataset.i, +knob.dataset.k)) swipeTo(0);
  swipe = null;
  setTimeout(() => { if (!row.matches(".swiping")) { row.classList.remove("settling"); row.style.width = row.style.gridTemplateColumns = ""; } }, 180);
});
// Safari wendet :active nur an, wenn die Seite auf Berührungen hört.
let touch = null;
document.addEventListener("touchstart", e => { touch = e.touches[0]; }, { passive: true });
// Safari scrollt sonst die Seite hinter einem offenen Pop-up.
document.addEventListener("touchmove", e => {
  const d = [...document.querySelectorAll("dialog[open]")].pop();
  if (!d || !touch || e.touches.length > 1 || !e.cancelable || (e.target === document.activeElement && e.target.matches("input"))) return;
  const t = e.touches[0], sideways = Math.abs(t.clientX - touch.clientX) > Math.abs(t.clientY - touch.clientY);
  for (let el = e.target; el && d.contains(el); el = el.parentElement) {
    const style = getComputedStyle(el);
    if (sideways ? el.scrollWidth > el.clientWidth && style.overflowX === "auto" : el.scrollHeight > el.clientHeight && style.overflowY === "auto") return;
  }
  e.preventDefault();
}, { passive: false });
document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  if ("search" in d) { listQuery = el.value; $("#results").innerHTML = listResults(); }
  else if ("pickerSearch" in d) { picker.q = el.value; updatePicker(); }
  else if ("planName" in d) { const p = target(); p.name = el.value; changed(p, false); }
  else if ("rest" in d) typeRest(el);
  else if ("planSet" in d) {
    const p = target(), v = parseInput(el.value);
    p.items[+d.i].sets[+d.planSet][d.f] = d.f === "r" ? v || null : v;
    refreshHints(el.closest(".plan-page"), p.items[+d.i], undefined, true);
    changed(p, false);
  } else if ("set" in d) {
    const t = target(), s = t.items[+d.i].sets[+d.set];
    s[d.f] = parseInput(el.value);
    if (s.done && !hasData(s, exercise(t.items[+d.i].ex).type)) {
      s.done = false;
    }
    refreshRow(el.closest(".set-row"), t, +d.i, s);
    changed(t, false);
  }
});
document.addEventListener("change", e => {
  const el = e.target, d = el.dataset;
  if ("set" in d) el.value = inputNum(target().items[+d.i].sets[+d.set][d.f]);
  else if ("planSet" in d) el.value = inputNum(target().items[+d.i].sets[+d.planSet][d.f]);
  else if ("progress" in d) { chosenExercise = el.value; render(); }
  else if ("import" in d && el.files[0]) importFile(el.files[0]);
});
document.addEventListener("submit", e => {
  if (!e.target.matches("[data-new-ex]")) return;
  e.preventDefault();
  const f = new FormData(e.target), name = f.get("name").trim();
  if (!name) return toast("Bitte einen Namen eingeben.");
  if (allExercises().some(x => normalize(x.name) === normalize(name))) return toast("Eine Übung mit diesem Namen gibt es schon.");
  const ex = { id: "eigen-" + uid(), name, cat: f.get("cat"), gear: f.get("gear").trim() || "Eigene Übung", type: f.get("type"), tags: "eigene", custom: true };
  db.custom.push(ex); save();
  if (picker) {
    openPicker({ q: name, cat: "", picked: [...picker.picked, ex.id] });
  } else { dialog.close(); go(link("exercise", ex.id)); }
});
function showTip(e) {
  const hit = e.target.closest?.("[data-tip]");
  tip.hidden = !hit;
  if (!hit) return;
  tip.textContent = hit.dataset.tip;
  tip.style.left = Math.max(8, Math.min(e.clientX - tip.offsetWidth / 2, innerWidth - tip.offsetWidth - 8)) + "px";
  tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 18) + "px";
}
document.addEventListener("pointermove", showTip);
document.addEventListener("pointerdown", showTip);
addEventListener("scroll", () => { tip.hidden = true; }, { passive: true, capture: true });
addEventListener("hashchange", e => {
  const old = new URL(e.oldURL).hash || "#/training";
  if (route().view === "exercise" && !old.startsWith("#/exercise/")) cameFrom = /^#\/(exercises|category)/.test(old) ? "" : old;
  if (route().view === "session" && !(old.startsWith("#/exercise/") && cameFrom === location.hash)) sessionBack = /^#\/($|training|workout)/.test(old) ? "#/training" : "#/stats";
  const wasPlan = old.startsWith("#/plan/"), isPlan = route().view === "plan";
  // Ein Workout ohne Namen und Übungen wurde nur angelegt und wieder geschlossen.
  if ((wasPlan || old.startsWith("#/create/")) && !isPlanView(route().view)) { db.plans = db.plans.filter(p => p.name.trim() || p.items.length); save(); }
  if (dialog.open) dialog.close();
  menu.close();
  closeAsk(false);
  render();
  if (!(isPlan && old === "#/training") && !(wasPlan && route().view === "training")) scrollTo(0, 0);
});
addEventListener("storage", e => { if (e.key === KEY) { db = load(); if (dialog.open) dialog.close(); menu.close(); closeAsk(false); render(); } });
let lastWidth = innerWidth;
addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; if (["stats", "exercise", "plan", "create", "workout"].includes(route().view)) render(); } });
setInterval(() => { if (runningPause()) pauseTick(); }, 250);
setInterval(() => { const el = $("#elapsed"), now = el && db.active && elapsed(db.active); if (now && el.textContent !== now) el.textContent = now; }, 100);

render();
navigator.storage?.persist?.().catch(() => {});
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.ready.then(saveImages).catch(() => {});
  navigator.serviceWorker.addEventListener("message", e => { if (e.data === "update") { outdated = true; updateApp(); } });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !navigator.serviceWorker.controller) return;
    for (const f of ["./", "styles.css", "exercises.js", "guide.js", "app.js"]) fetch(f + "?check").catch(() => {});
  });
  addEventListener("hashchange", () => setTimeout(updateApp));
}
// Lädt die neue Version, aber nicht mitten in einer Eingabe und höchstens alle 30 Sekunden.
let outdated = false;
function updateApp() {
  if (!outdated || $("dialog[open]") || document.activeElement?.matches("input, select, textarea")) return;
  if (Date.now() - (sessionStorage.getItem("fitnez2.reload") || 0) < 30000) return;
  sessionStorage.setItem("fitnez2.reload", Date.now());
  location.reload();
}
// Lädt alle Übungsbilder nach und nach, damit sie auch ohne Internet da sind.
async function saveImages() {
  const cache = await caches.open("fitnez2-figuren2");
  const saved = new Set((await cache.keys()).map(q => q.url));
  const names = [...new Set(Object.values(GUIDE).flatMap(g => g.img))];
  // Von hinten abgearbeitet: erst die kleinen Bilder für die Listen, dann die großen.
  const missing = ["gross", "klein"].flatMap(size => names.map(n => new URL(imageUrl(n, size), location.href).href)).filter(u => !saved.has(u));
  const worker = async () => { while (missing.length) await cache.add(missing.pop()); };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
