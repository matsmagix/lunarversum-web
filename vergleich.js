// ⚔️ Ausrüstungs-Vergleich: dein WoW-Forever-Charakter gegen die Beute des Bosses
// Daten kommen über bot.lunarversum.de von der Blizzard-Schnittstelle.
(function () {
  const tabelle = document.querySelector(".beute-tabelle");
  const box = document.querySelector(".char-box");
  if (!tabelle || !box) return;
  box.insertAdjacentHTML("beforeend", `
    <p class="char-erklaerung">Erst beim Vergleichen fragt der Bot Blizzard ab. Eingaben bleiben in diesem Browser.
    <a href="../../datenschutz.html#vergleich">Datenschutz</a> · Schätzwerte je Spezialisierung</p>
    <form class="char-form">
      <input id="char-name" placeholder="Vorname" aria-label="Vorname" required>
      <input id="char-nachname" placeholder="Nachname" aria-label="Nachname" required>
      <select id="char-region" aria-label="Region"><option value="eu">EU</option><option value="us">US</option></select>
      <select id="char-regelsatz" aria-label="Regelsatz"><option value="">Alle Regelsätze</option>
        <option>Normal</option><option>PvP</option><option>Rollenspiel</option><option>RP-PvP</option><option>Hardcore</option></select>
      <button class="knopf-haupt">Vergleichen</button>
    </form>
    <div class="char-info" hidden><span class="char-titel"></span>
      <label>Spezialisierung <select id="char-spec"></select></label>
      <button class="knopf-leise" id="char-neu">Aktualisieren</button>
    </div>
    <p class="char-meldung" role="status" hidden></p>
    <button class="knopf-leise" id="char-weg">Eingaben löschen</button>`);
  tabelle.querySelector("thead tr").insertAdjacentHTML("beforeend", '<th class="du">Vergleich</th>');
  tabelle.querySelectorAll("tbody tr[data-kat]").forEach(tr => tr.insertAdjacentHTML("beforeend", '<td class="du"></td>'));
  const QUELLE = "https://bot.lunarversum.de";

  // Gewichte pro Punkt (Schätzwerte im Stil von Classic, 1 = Hauptwert der Rolle)
  const PROFILE = {
    nahkampf_str: { ap: 1, str: 2.2, agi: 1.3, crit: 26, hit: 22, sta: 0.2, dps: 12 },
    tank: { sta: 1.5, def: 1.6, armor: 0.1, dodge: 22, parry: 18, block: 8, blockwert: 0.4, str: 0.6, agi: 1.0, hit: 8, ap: 0.15 },
    baer: { sta: 1.4, agi: 1.3, armor: 0.12, def: 1.2, dodge: 20, str: 0.9, ap: 0.35, hit: 10, crit: 8 },
    katze: { ap: 1, agi: 2.1, str: 2.0, crit: 22, hit: 20, sta: 0.2 },
    schurke: { ap: 1, agi: 1.9, str: 1.0, crit: 25, hit: 25, dps: 10, sta: 0.2 },
    jaeger: { rap: 1, ap: 0.3, agi: 2.0, int: 0.4, crit: 22, hit: 22, dps: 8, sta: 0.2, mp5: 0.8 },
    verstaerkung: { ap: 1, str: 2.0, agi: 1.3, crit: 22, hit: 20, int: 0.3, dps: 12, sta: 0.2 },
    caster: { sp: 1, int: 0.4, spi: 0.05, scrit: 11, shit: 12, sta: 0.1, mp5: 0.6 },
    caster_wille: { sp: 1, int: 0.35, spi: 0.25, scrit: 9, shit: 12, sta: 0.15, mp5: 0.4 },
    heiler: { heal: 1, sp: 1, int: 0.7, spi: 0.3, mp5: 2.0, scrit: 8, sta: 0.1 },
    heiler_pala: { heal: 1, sp: 1, int: 0.9, spi: 0.05, mp5: 2.0, scrit: 10, sta: 0.1 },
    heiler_priester: { heal: 1, sp: 1, int: 0.6, spi: 0.6, mp5: 2.0, scrit: 7, sta: 0.1 },
  };
  const KLASSEN = {
    Warrior: { de: "Krieger", r: "plate", filter: "plate|Harbinger", specs: [["Arms", "Waffen", "nahkampf_str"], ["Fury", "Furor", "nahkampf_str"], ["Protection", "Schutz", "tank"]] },
    Paladin: { de: "Paladin", r: "plate", filter: "plate|Sentinel", specs: [["Holy", "Heilig", "heiler_pala"], ["Protection", "Schutz", "tank"], ["Retribution", "Vergeltung", "nahkampf_str"]] },
    Hunter: { de: "Jäger", r: "mail", filter: "mail|Warden", specs: [["Beast Mastery", "Tierherrschaft", "jaeger"], ["Marksmanship", "Treffsicherheit", "jaeger"], ["Survival", "Überleben", "jaeger"]] },
    Shaman: { de: "Schamane", r: "mail", filter: "mail|Harbinger", specs: [["Elemental", "Elementar", "caster"], ["Enhancement", "Verstärkung", "verstaerkung"], ["Restoration", "Wiederherstellung", "heiler"]] },
    Rogue: { de: "Schurke", r: "leather", filter: "leather|Sentinel", specs: [["Assassination", "Meucheln", "schurke"], ["Combat", "Kampf", "schurke"], ["Subtlety", "Täuschung", "schurke"]] },
    Druid: { de: "Druide", r: "leather", filter: "leather|Warden", specs: [["Balance", "Gleichgewicht", "caster"], ["Feral Combat", "Wilder Kampf (Katze)", "katze"], ["Bear", "Wilder Kampf (Bär)", "baer"], ["Restoration", "Wiederherstellung", "heiler"]] },
    Mage: { de: "Magier", r: "cloth", filter: "cloth|Warden", specs: [["Arcane", "Arkan", "caster"], ["Fire", "Feuer", "caster"], ["Frost", "Frost", "caster"]] },
    Priest: { de: "Priester", r: "cloth", filter: "cloth|Sentinel", specs: [["Discipline", "Disziplin", "heiler_priester"], ["Holy", "Heilig", "heiler_priester"], ["Shadow", "Schatten", "caster_wille"]] },
    Warlock: { de: "Hexenmeister", r: "cloth", filter: "cloth|Harbinger", specs: [["Affliction", "Gebrechen", "caster_wille"], ["Demonology", "Dämonologie", "caster_wille"], ["Destruction", "Zerstörung", "caster"]] },
  };
  const RANG = { Cloth: 1, Leather: 2, Mail: 3, Plate: 4 };
  const RANG_KLASSE = { cloth: 1, leather: 2, mail: 3, plate: 4 };
  const PLAETZE = {
    HEAD: ["HEAD"], NECK: ["NECK"], SHOULDER: ["SHOULDER"], CLOAK: ["BACK"], CHEST: ["CHEST"], ROBE: ["CHEST"],
    WRIST: ["WRIST"], HAND: ["HANDS"], WAIST: ["WAIST"], LEGS: ["LEGS"], FEET: ["FEET"],
    FINGER: ["FINGER_1", "FINGER_2"], TRINKET: ["TRINKET_1", "TRINKET_2"],
    WEAPON: ["MAIN_HAND", "OFF_HAND"], WEAPONMAINHAND: ["MAIN_HAND"], WEAPONOFFHAND: ["OFF_HAND"],
    SHIELD: ["OFF_HAND"], HOLDABLE: ["OFF_HAND"], TWOHWEAPON: ["MAIN_HAND"],
    RANGED: ["RANGED"], RANGEDRIGHT: ["RANGED"], THROWN: ["RANGED"], RELIC: ["RANGED"],
  };
  const NAMEN = {
    str: "Stärke", agi: "Beweglichkeit", sta: "Ausdauer", int: "Intelligenz", spi: "Willenskraft",
    ap: "Angriffskraft", rap: "Distanz-Angriffskraft", sp: "Zaubermacht", heal: "Heilung", mp5: "Mana alle 5 Sek.",
    def: "Verteidigung", armor: "Rüstung", dodge: "% Ausweichen", parry: "% Parieren", block: "% Blocken",
    blockwert: "Blockwert", crit: "% Krit", hit: "% Treffer", scrit: "% Zauberkrit", shit: "% Zaubertreffer", dps: "Waffen-DPS",
  };

  const $ = (s) => box.querySelector(s);
  const form = $(".char-form"), info = $(".char-info"), meldung = $(".char-meldung");
  const eName = $("#char-name"), eNach = $("#char-nachname"), eRegion = $("#char-region"), eRegel = $("#char-regelsatz"), eSpec = $("#char-spec");
  const cache = new Map();
  let anfrage;
  let char = null, itemWerte = {}, gespeichert = {};
  try { gespeichert = JSON.parse(localStorage.getItem("lv-char") || "{}"); } catch (e) {}

  if (!gespeichert || typeof gespeichert !== "object" || Array.isArray(gespeichert)) gespeichert = {};

  function zeigeMeldung(text, fehler) {
    meldung.textContent = text || "";
    meldung.hidden = !text;
    meldung.classList.toggle("fehler", !!fehler);
  }
  function speichern() {
    try { localStorage.setItem("lv-char", JSON.stringify(gespeichert)); } catch (e) {}
  }
  function wertung(w, profil) {
    let s = 0;
    for (const k in profil) s += (w[k] || 0) * profil[k];
    return s;
  }
  function profil() {
    const k = KLASSEN[char.klasse];
    const spec = k && (k.specs.find((s) => s[0] === eSpec.value) || k.specs[0]);
    return PROFILE[spec ? spec[2] : "nahkampf_str"];
  }
  function angelegt(slot) { return char.ausruestung.find((x) => x.slot === slot); }

  function vergleiche(item) {
    // -> {text, klasse, alt, neuW, altW}
    const k = KLASSEN[char.klasse];
    if (item.art in RANG && k && RANG[item.art] > RANG_KLASSE[k.r]) return { text: "nicht tragbar", klasse: "grau" };
    const plaetze = PLAETZE[item.platz];
    if (!plaetze) return { text: "–", klasse: "grau", titel: "Kein Ausrüstungsteil" };
    const p = profil();
    const neuW = wertung(item.w, p);
    if (neuW <= 0) return { text: "–", klasse: "grau", titel: "Keine Werte, die für deine Spezialisierung zählen" };
    let kandidaten = plaetze.map(angelegt);
    if (item.platz === "WEAPON") {   // Einhand: Nebenhand nur, wenn dort schon eine Waffe steckt
      const neben = angelegt("OFF_HAND");
      if (!neben || neben.platz !== "WEAPON") kandidaten = [angelegt("MAIN_HAND")];
    }
    let alt = null, altW = Infinity;
    for (const x of kandidaten) {
      const w = x ? wertung(x.w, p) : 0;
      if (w < altW) { altW = w; alt = x; }
    }
    if (item.platz === "TWOHWEAPON") {   // Zweihand ersetzt Haupt- UND Nebenhand
      const neben = angelegt("OFF_HAND");
      if (neben) altW += wertung(neben.w, p);
    }
    if (alt && alt.name === item.name) return { text: "angelegt ✓", klasse: "gruen", alt, neuW, altW };
    if (!alt || altW <= 0) return { text: "neu", klasse: "gruen", titel: "Der Platz ist bei dir leer", alt, neuW, altW: 0 };
    const pct = ((neuW - altW) / altW) * 100;
    const text = Math.abs(pct) < 0.5 ? "≈ gleich" : (pct > 0 ? "+" : "−") + Math.abs(pct).toFixed(pct > -10 && pct < 10 ? 1 : 0).replace(".", ",") + " %";
    return { text, klasse: pct >= 0.5 ? "gruen" : pct <= -0.5 ? "rot" : "grau", alt, neuW, altW };
  }

  function unterschiede(neu, alt) {
    const p = profil(), teile = [];
    const keys = new Set([...Object.keys(neu.w), ...Object.keys(alt ? alt.w : {})]);
    for (const k of keys) {
      if (!(k in p) || !NAMEN[k]) continue;
      const d = Math.round(((neu.w[k] || 0) - (alt ? alt.w[k] || 0 : 0)) * 10) / 10;
      if (!d) continue;
      const zahl = String(Math.abs(d)).replace(".", ",");
      teile.push(`<span class="${d > 0 ? "plus" : "minus"}">${d > 0 ? "+" : "−"}${NAMEN[k].startsWith("%") ? zahl + " " + NAMEN[k] : zahl + " " + NAMEN[k]}</span>`);
    }
    return teile.join(" · ") || "keine Unterschiede bei den gewichteten Werten";
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

  function zeichnen() {
    tabelle.querySelectorAll("tr.du-detail").forEach((x) => x.remove());
    tabelle.classList.toggle("mit-du", !!char);
    tabelle.querySelectorAll("tbody tr[data-kat]").forEach((tr) => {
      const zelle = tr.querySelector("td.du");
      if (!zelle) return;
      tr.classList.remove("klickbar");
      tr._vergleich = null;
      if (!char) { zelle.textContent = ""; return; }
      if (tr.dataset.kat === "tier") { zelle.innerHTML = '<span class="du-wert grau" title="Wird beim Händler gegen dein Klassen-Teil getauscht">Token</span>'; return; }
      const item = itemWerte[tr.dataset.id];
      if (!item) { zelle.innerHTML = '<span class="du-wert grau" title="Für dieses Item gibt es noch keine Daten">–</span>'; return; }
      const v = vergleiche(item);
      tr._vergleich = v; tr._item = item;
      zelle.innerHTML = `<span class="du-wert ${v.klasse}"${v.titel ? ` title="${esc(v.titel)}"` : ""}>${esc(v.text)}</span>`;
      if (v.neuW !== undefined) tr.classList.add("klickbar");
    });
  }

  tabelle.addEventListener("click", (ev) => {
    if (ev.target.closest("a")) return;
    const tr = ev.target.closest("tr.klickbar");
    if (!tr) return;
    const offen = tr.nextElementSibling && tr.nextElementSibling.classList.contains("du-detail");
    tabelle.querySelectorAll("tr.du-detail").forEach((x) => x.remove());
    if (offen) return;
    const v = tr._vergleich, item = tr._item;
    const d = document.createElement("tr");
    d.className = "du-detail";
    const alt = v.alt ? `<b>${esc(v.alt.name)}</b> (Stufe ${esc(v.alt.stufe || "?")})` : "<i>leerer Platz</i>";
    d.innerHTML = `<td colspan="5"><div>🔁 Ersetzt bei dir: ${alt}</div>
      <div>📊 Wertung: ${Math.round(v.altW)} → <b>${Math.round(v.neuW)}</b></div>
      <div>📋 ${unterschiede(item, v.alt)}</div></td>`;
    tr.after(d);
  });

  async function itemsLaden(region, signal) {
    const werte = cache.get(region) || {};
    const ids = [...new Set([...tabelle.querySelectorAll("tr[data-id]")].map((t) => t.dataset.id))];
    const fehlen = ids.filter(i => !(i in werte));
    for (let i = 0; i < fehlen.length; i += 60) {
      const gruppe = fehlen.slice(i, i + 60);
      const r = await fetch(`${QUELLE}/wow/items?region=${region}&ids=${gruppe.join(",")}`, { signal });
      if (!r.ok) throw Error("Gegenstände konnten nicht geladen werden.");
      const daten = await r.json();
      signal.throwIfAborted();
      for (const id of gruppe) if (daten[id]) werte[id] = daten[id];
    }
    cache.set(region, werte);
    return werte;
  }

  function specsFuellen() {
    const k = KLASSEN[char.klasse];
    eSpec.innerHTML = "";
    (k ? k.specs : [["", "–", "nahkampf_str"]]).forEach(([en, de]) => {
      const o = document.createElement("option"); o.value = en; o.textContent = de; eSpec.appendChild(o);
    });
    let wahl = gespeichert.spec;
    if (!k || !k.specs.some((s) => s[0] === wahl)) wahl = k && k.specs.some((s) => s[0] === char.spec) ? char.spec : (k ? k.specs[0][0] : "");
    eSpec.value = wahl;
  }

  async function laden(name, nachname, region, regelsatz) {
    anfrage?.abort();
    const aktuell = anfrage = new AbortController();
    const signal = AbortSignal.any([aktuell.signal, AbortSignal.timeout(20000)]);
    zeigeMeldung("⏳ Hole deinen Charakter von Blizzard …");
    try {
      const r = await fetch(`${QUELLE}/wow/charakter?name=${encodeURIComponent(name)}&nachname=${encodeURIComponent(nachname)}&region=${region}&regelsatz=${encodeURIComponent(regelsatz || "")}`, { signal });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.fehler || "Das hat leider nicht geklappt.");
      signal.throwIfAborted();
      if (!d.name || !Array.isArray(d.ausruestung)) throw Error("Unvollständige Charakterdaten.");
      const werte = await itemsLaden(region, signal);
      signal.throwIfAborted();
      itemWerte = werte;
      char = d;
      if (gespeichert.name !== name || gespeichert.nachname !== nachname || gespeichert.region !== region || gespeichert.regelsatz !== regelsatz) delete gespeichert.spec;
      Object.assign(gespeichert, { name, nachname, region, regelsatz });
      speichern();
      specsFuellen();
      const k = KLASSEN[char.klasse];
      $(".char-titel").textContent = `${char.name} · ${k ? k.de : char.klasse || "?"} · Stufe ${char.stufe || "?"}` + (char.regelsatz || regelsatz ? ` · ${char.regelsatz || regelsatz}` : "") + ` · ${(char.region || "eu").toUpperCase()}`;
      form.hidden = true; info.hidden = false;
      zeigeMeldung("");
      const filter = document.querySelector(".klasse-filter");
      if (k && filter && !filter.value) { filter.value = k.filter; filter.dispatchEvent(new Event("change")); }
      zeichnen();
    } catch (e) {
      if (aktuell.signal.aborted) return;
      char = null; zeichnen();
      form.hidden = false; info.hidden = true;
      zeigeMeldung(e.name === "TimeoutError" || e.message === "Failed to fetch" ? "Der Bot ist gerade nicht erreichbar – bitte später nochmal." : e.message, true);
    }
  }

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const n = eName.value.trim(), nn = eNach.value.trim();
    if (!n || !nn) return zeigeMeldung("Bitte Vor- und Nachnamen eingeben – in WoW Forever hat jeder Charakter beides.", true);
    laden(n, nn, eRegion.value, eRegel.value);
  });
  eSpec.addEventListener("change", () => { gespeichert.spec = eSpec.value; speichern(); zeichnen(); });
  $("#char-weg").addEventListener("click", () => {
    anfrage?.abort();
    char = null; gespeichert = {}; form.reset();
    $(".char-titel").textContent = "";
    eSpec.replaceChildren();
    try { localStorage.removeItem("lv-char"); } catch { /* Speicher blockiert */ }
    form.hidden = false; info.hidden = true; zeigeMeldung(""); zeichnen();
  });
  $("#char-neu").addEventListener("click", () => {
    if (gespeichert.name) laden(gespeichert.name, gespeichert.nachname, gespeichert.region || "eu", gespeichert.regelsatz);
  });

  if (gespeichert.name && gespeichert.nachname) {
    eName.value = gespeichert.name; eNach.value = gespeichert.nachname; eRegion.value = gespeichert.region || "eu"; eRegel.value = gespeichert.regelsatz || "";
  }
})();
