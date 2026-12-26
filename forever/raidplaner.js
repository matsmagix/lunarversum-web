// 🗓️ Raidplaner für WoW Forever – läuft komplett im Browser
(function () {
  const D = window.PLANER_DATEN;
  const KLASSEN = {
    krieger: ["Krieger", "#C69B6D"], paladin: ["Paladin", "#F48CBA"], jaeger: ["Jäger", "#AAD372"], schurke: ["Schurke", "#FFF468"],
    priester: ["Priester", "#FFFFFF"], schamane: ["Schamane", "#0070DD"], magier: ["Magier", "#3FC7EB"], hexer: ["Hexenmeister", "#8788EE"],
    druide: ["Druide", "#FF7C0A"],
  };
  const ROLLEN = { T: "🛡️", H: "💚", M: "⚔️", R: "🏹" };
  const $ = (id) => document.getElementById(id);
  const leer = () => ({ raid: D.raids[0].slug, boss: D.raids[0].bosse[0].slug, kader: [], aufgaben: {}, gruppen: [] });
  let plan, vorschau = false;

  // ---------- Speichern / Laden ----------
  const kodieren = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dekodieren = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
  function hinweis(text) {
    $("p-hinweis").textContent = text;
    $("p-hinweis").hidden = !text;
  }

  function lesen(d) {
    const raid = D.raids.find((r) => r.slug === d?.raid);
    if (!raid || !Array.isArray(d.kader) || d.kader.length > 40 ||
        !d.kader.every((s) => typeof s?.id === "string" && typeof s.name === "string" &&
          Object.hasOwn(KLASSEN, s.klasse) && Object.hasOwn(ROLLEN, s.rolle)) ||
        new Set(d.kader.map(s => s.id)).size !== d.kader.length) throw Error("Ungültiger Kader");
    const gruppen = d.gruppen ?? [];
    const aufgaben = d.aufgaben ?? {};
    const objekt = (v) => v && typeof v === "object" && !Array.isArray(v);
    if (!Array.isArray(gruppen) || !gruppen.every(Array.isArray) ||
        !objekt(aufgaben) || !Object.values(aufgaben).every(objekt)) throw Error("Ungültiger Plan");
    const boss = raid.bosse.find(b => b.slug === d.boss) || raid.bosse[0];
    return { raid: raid.slug, boss: boss.slug, kader: d.kader, gruppen, aufgaben };
  }

  function laden() {
    hinweis("");
    plan = leer();
    vorschau = false;
    if (location.hash.startsWith("#plan=")) {
      try {
        plan = lesen(dekodieren(location.hash.slice(6)));
        vorschau = true;
      } catch {
        hinweis("Der Link ist ungültig. Dein eigener Plan bleibt erhalten.");
        history.replaceState(null, "", location.href.split("#")[0]);
      }
    }
    if (!vorschau) {
      try {
        const lokal = localStorage.getItem("lv-raidplan");
        if (lokal) plan = lesen(JSON.parse(lokal));
      } catch { hinweis("Der eigene Plan konnte nicht geladen werden. Prüfe den Browserspeicher."); }
    }
    $("p-vorschau").hidden = !vorschau;
    aufraeumen();
    alles(false);
  }

  function speichern() {
    if (vorschau) return;
    try {
      localStorage.setItem("lv-raidplan", JSON.stringify(plan));
      return true;
    } catch { hinweis("Speichern nicht möglich. Sichere deinen Plan über „Link kopieren“."); }
  }

  $("p-uebernehmen").onclick = () => {
    if (!vorschau || !confirm("Den eigenen Plan in diesem Browser durch diese Vorschau ersetzen?")) return;
    vorschau = false;
    if (!speichern()) { vorschau = true; return; }
    history.replaceState(null, "", location.href.split("#")[0]);
    $("p-vorschau").hidden = true;
    hinweis("Dein neuer Plan ist gespeichert.");
  };
  $("p-zurueck").onclick = () => {
    history.replaceState(null, "", location.href.split("#")[0]);
    laden();
  };
  window.addEventListener("hashchange", laden);

  const raid = () => D.raids.find((r) => r.slug === plan.raid) || D.raids[0];
  const boss = () => raid().bosse.find((b) => b.slug === plan.boss) || raid().bosse[0];
  const spieler = (id) => plan.kader.find((s) => s.id === id);
  const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); Object.assign(e, attrs); if (text !== undefined) e.textContent = text; return e; };

  // ---------- Anzeige ----------
  function kopf() {
    const rs = $("p-raid"); rs.replaceChildren(...D.raids.map((r) => el("option", { value: r.slug, selected: r.slug === plan.raid }, `${r.name} (${r.groesse})`)));
    const bs = $("p-boss"); bs.replaceChildren(...raid().bosse.map((b, i) => el("option", { value: b.slug, selected: b.slug === boss().slug }, `${i + 1}. ${b.name}`)));
    $("p-guide").href = `${raid().slug}/${boss().slug}.html`;
    $("p-boss-name").textContent = boss().name;
    const z = { T: 0, H: 0, M: 0, R: 0 }; plan.kader.forEach((s) => z[s.rolle]++);
    const [t, h, d] = boss().setup.split(" · ");
    $("p-zaehler").innerHTML = "";
    const txt = el("span", {}, `${plan.kader.length} / ${raid().groesse} Spieler · ${ROLLEN.T} ${z.T} · ${ROLLEN.H} ${z.H} · ⚔️🏹 ${z.M + z.R}`);
    const emp = el("span", { className: "leise" }, `Empfohlen: ${ROLLEN.T} ${t || "?"} · ${ROLLEN.H} ${h || "?"} · DPS ${d || "?"}`);
    $("p-zaehler").append(txt, emp);
  }
  function chip(s, mitEntfernen) {
    const k = KLASSEN[s.klasse] || ["?", "#999"];
    const c = el("span", { className: "spieler-chip", title: k[0] });
    c.style.setProperty("--k", k[1]);
    c.append(el("i", {}, ROLLEN[s.rolle]), el("b", {}, s.name));
    if (mitEntfernen) {
      const x = el("button", { type: "button", title: "Entfernen", ariaLabel: `${s.name} entfernen` }, "×");
      x.onclick = () => { plan.kader = plan.kader.filter((y) => y.id !== s.id); aufraeumen(); alles(); };
      c.append(x);
    }
    return c;
  }
  function kader() {
    const box = $("p-kader"); box.replaceChildren();
    if (!plan.kader.length) { box.append(el("p", { className: "hinweis-klein" }, "Noch niemand eingetragen.")); return; }
    ["T", "H", "M", "R"].forEach((r) => plan.kader.filter((s) => s.rolle === r).forEach((s) => box.append(chip(s, true))));
  }
  function aufgaben() {
    const box = $("p-aufgaben"); box.replaceChildren();
    const b = boss(); const zuw = plan.aufgaben[b.slug] || (plan.aufgaben[b.slug] = {});
    if (!b.aufgaben.length) { box.append(el("p", {}, "Für diesen Boss sind keine besonderen Aufgaben hinterlegt.")); return; }
    b.aufgaben.forEach((a, ai) => {
      for (let n = 0; n < a.anzahl; n++) {
        const key = `${ai}-${n}`;
        const zeile = el("label", { className: "aufgabe" });
        zeile.append(el("span", {}, a.anzahl > 1 ? `${a.name} ${n + 1}` : a.name));
        const sel = el("select");
        sel.append(el("option", { value: "" }, "– frei –"));
        const passend = plan.kader.filter((s) => a.rolle === "alle" || s.rolle === a.rolle);
        const rest = plan.kader.filter((s) => !passend.includes(s));
        const grp = (titel, liste) => { if (!liste.length) return; const g = el("optgroup", { label: titel }); liste.forEach((s) => g.append(el("option", { value: s.id, selected: zuw[key] === s.id }, `${ROLLEN[s.rolle]} ${s.name}`))); sel.append(g); };
        grp(a.rolle === "alle" ? "Alle Spieler" : "Passende Rolle", passend); grp("Andere", rest);
        sel.onchange = () => { if (sel.value) zuw[key] = sel.value; else delete zuw[key]; speichern(); };
        zeile.append(sel); box.append(zeile);
      }
    });
  }
  function gruppen() {
    const box = $("p-gruppen"); box.replaceChildren();
    if (!plan.gruppen.length) { box.append(el("p", { className: "hinweis-klein" }, "Klick auf „Gruppen verteilen“ – jede Gruppe bekommt möglichst einen Heiler.")); return; }
    plan.gruppen.forEach((g, i) => {
      const k = el("div", { className: "gruppe" }); k.append(el("h3", {}, `Gruppe ${i + 1}`));
      g.map(spieler).filter(Boolean).forEach((s) => k.append(chip(s, false)));
      box.append(k);
    });
  }
  function aufraeumen() {
    const ids = new Set(plan.kader.map((s) => s.id));
    Object.values(plan.aufgaben).forEach((z) => Object.keys(z).forEach((k) => { if (!ids.has(z[k])) delete z[k]; }));
    plan.gruppen = plan.gruppen.map((g) => g.filter((id) => ids.has(id))).filter((g) => g.length);
  }
  function alles(aenderung = true) { kopf(); kader(); aufgaben(); gruppen(); if (aenderung) speichern(); }

  // ---------- Aktionen ----------
  $("p-klasse").replaceChildren(...Object.entries(KLASSEN).map(([k, [n]]) => el("option", { value: k }, n)));
  $("p-raid").onchange = (e) => { plan.raid = e.target.value; plan.boss = raid().bosse[0].slug; alles(); };
  $("p-boss").onchange = (e) => { plan.boss = e.target.value; alles(); };
  $("p-neu").onsubmit = (e) => {
    e.preventDefault();
    const name = $("p-name").value.trim();
    if (!name) return;
    if (plan.kader.length >= 40) return melden("Maximal 40 Spieler.");
    plan.kader.push({ id: Math.random().toString(36).slice(2, 8), name, klasse: $("p-klasse").value, rolle: $("p-rolle").value });
    $("p-name").value = ""; $("p-name").focus(); alles();
  };
  $("p-leeren").onclick = () => { if (confirm("Wirklich den ganzen Kader löschen?")) { plan.kader = []; plan.aufgaben = {}; plan.gruppen = []; alles(); } };
  $("p-gruppen-knopf").onclick = () => {
    const anzahl = Math.max(1, Math.ceil(plan.kader.length / 5));
    const gr = Array.from({ length: anzahl }, () => []);
    const sortiert = [...plan.kader].sort((a, b) => "HTMR".indexOf(a.rolle) - "HTMR".indexOf(b.rolle));
    let i = 0;
    sortiert.forEach((s) => { let v = 0; while (gr[i % anzahl].length >= 5 && v++ < anzahl) i++; gr[i % anzahl].push(s.id); i++; });
    plan.gruppen = gr; alles();
  };
  function melden(t) { const m = $("p-meldung"); m.textContent = t; clearTimeout(melden.t); melden.t = setTimeout(() => (m.textContent = ""), 3000); }
  async function kopieren(text, ok) {
    try { await navigator.clipboard.writeText(text); melden(ok); }
    catch (e) { prompt("Zum Kopieren markieren:", text); }
  }
  $("p-link").onclick = () => {
    const url = location.href.split("#")[0] + "#plan=" + kodieren(plan);
    kopieren(url, "✅ Link kopiert!");
  };
  $("p-discord").onclick = () => {
    const b = boss(), zuw = plan.aufgaben[b.slug] || {};
    const zeilen = [`**${raid().name} – ${b.name}**`];
    b.aufgaben.forEach((a, ai) => {
      const namen = [];
      for (let n = 0; n < a.anzahl; n++) { const s = spieler(zuw[`${ai}-${n}`]); if (s) namen.push(s.name); }
      zeilen.push(`• ${a.name}: ${namen.length ? namen.join(", ") : "–"}`);
    });
    if (plan.gruppen.length) {
      zeilen.push("", "**Gruppen**");
      plan.gruppen.forEach((g, i) => zeilen.push(`${i + 1}: ${g.map(spieler).filter(Boolean).map((s) => s.name).join(", ")}`));
    }
    zeilen.push("", `Guide: https://lunarversum.de/forever/${raid().slug}/${b.slug}.html`);
    kopieren(zeilen.join("\n"), "✅ Für Discord kopiert!");
  };

  laden();
})();
