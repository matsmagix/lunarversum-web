// 🔍 Suche für lunarversum.de – läuft komplett im Browser (Index: suche.json)
// Öffnen: Lupe in der Kopfzeile, Taste „/“ oder Strg+K
(function () {
  const skript = document.currentScript;
  const BASIS = skript ? skript.src.replace(/suche\.js(\?.*)?$/, "") : "/";
  const ARTEN = { news: "📰 News", seite: "📄 Seiten", guide: "⚔️ Guides", boss: "🐉 Bosse", item: "💰 Beute", befehl: "🦊 Bot-Befehle" };
  const REIHENFOLGE = ["seite", "news", "guide", "boss", "item", "befehl"];
  let index = null, ladeVersprechen = null, treffer = [], auswahl = 0;

  const norm = (s) => String(s || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---------- Kopfzeile: Lupe einfügen ----------
  const kopf = document.querySelector("header");
  if (!kopf) return;
  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "such-knopf";
  knopf.setAttribute("aria-label", "Suche öffnen");
  knopf.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><span class="such-tipp">Suchen</span><kbd>/</kbd>';
  kopf.appendChild(knopf);

  // ---------- Fenster ----------
  const fenster = document.createElement("div");
  fenster.className = "such-fenster";
  fenster.hidden = true;
  fenster.innerHTML = `
    <div class="such-hintergrund" data-zu></div>
    <div class="such-box" role="dialog" aria-modal="true" aria-label="Suche">
      <div class="such-zeile">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
        <input type="search" placeholder="Seiten, Bosse, Items, Bot-Befehle …" autocomplete="off" spellcheck="false" aria-label="Suchbegriff">
        <button type="button" class="such-zu" data-zu aria-label="Schließen">Esc</button>
      </div>
      <div class="such-liste" role="listbox"></div>
      <div class="such-fuss"><span>↑↓ auswählen · Enter öffnen · Esc schließen</span></div>
    </div>`;
  document.body.appendChild(fenster);
  const eingabe = fenster.querySelector("input");
  const liste = fenster.querySelector(".such-liste");

  function laden() {
    if (!ladeVersprechen) {
      ladeVersprechen = fetch(BASIS + "suche.json", { cache: "no-cache" })
        .then((r) => r.json())
        .then((d) => {
          index = d.eintraege.map((e) => ({ ...e, _t: norm(e.t), _h: norm(e.h), _s: norm(e.s), _x: norm(e.x), _b: norm(e.b) }));
          // News kommen live vom Bot dazu (wenn er erreichbar ist)
          return fetch("https://bot.lunarversum.de/webseite/news.json", { cache: "no-store" }).then((r) => r.json()).then((n) => {
            const text = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
            (n.beitraege || []).forEach((b) => {
              const e = { t: b.titel, u: "/news.html#" + encodeURIComponent(b.id), b: "📰 " + b.thema_name, s: b.anriss || "",
                          h: "", x: text(b.html).slice(0, 4000), a: "news" };
              index.push({ ...e, _t: norm(e.t), _h: "", _s: norm(e.s), _x: norm(e.x), _b: norm(e.b) });
            });
          }).catch(() => {});
        })
        .catch(() => { ladeVersprechen = null; liste.innerHTML = '<p class="such-leer">😴 Die Suche konnte nicht geladen werden.</p>'; });
    }
    return ladeVersprechen;
  }

  function oeffnen() {
    fenster.hidden = false;
    document.documentElement.classList.add("such-offen");
    eingabe.value = "";
    zeigen();
    setTimeout(() => eingabe.focus(), 20);
    laden().then(zeigen);
  }
  function schliessen() {
    fenster.hidden = true;
    document.documentElement.classList.remove("such-offen");
    knopf.focus();
  }

  // ---------- Suchen ----------
  function wertung(e, woerter) {
    let punkte = 0;
    for (const w of woerter) {
      let p = 0;
      if (e._t === w) p = 120;
      else if (e._t.startsWith(w)) p = 80;
      else if (new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(e._t)) p = 60;
      else if (e._t.includes(w)) p = 40;
      else if (e._h.includes(w)) p = 25;
      else if (e._s.includes(w) || e._b.includes(w)) p = 15;
      else if (e._x.includes(w)) p = 8;
      if (!p) return 0;                    // jedes Wort muss vorkommen
      punkte += p;
    }
    if (e.a === "seite" || e.a === "guide") punkte += 4;
    if (e.a === "item") punkte -= 3;
    return punkte;
  }

  function markieren(text, woerter) {
    let html = esc(text);
    for (const w of woerter) {
      if (w.length < 2) continue;
      const muster = new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      html = html.replace(muster, "<mark>$1</mark>");
    }
    return html;
  }

  function ausschnitt(e, woerter) {
    if (!e.x || !woerter.length) return e.s || "";
    const quelle = e.x, n = norm(quelle);
    const pos = Math.min(...woerter.map((w) => n.indexOf(w)).filter((i) => i >= 0));
    if (!isFinite(pos) || norm(e.t + " " + (e.s || "")).includes(woerter[0])) return e.s || "";
    const start = Math.max(0, pos - 60);
    return (start ? "… " : "") + quelle.slice(start, start + 170) + " …";
  }

  function zeigen() {
    const anfrage = norm(eingabe.value).trim();
    if (!anfrage) {
      liste.innerHTML = `<div class="such-start"><p>Wonach suchst du?</p><div class="such-vorschlaege">
        ${["Chillhowl", "Raidplaner", "Onyxia", "Stream-Plan", "/fakt", "Beute Plate"].map((v) => `<button type="button" data-vorschlag="${esc(v)}">${esc(v)}</button>`).join("")}
      </div></div>`;
      treffer = [];
      return;
    }
    if (!index) { liste.innerHTML = '<p class="such-leer">⏳ Lade …</p>'; return; }
    const woerter = anfrage.split(/\s+/).filter(Boolean);
    treffer = index.map((e) => [wertung(e, woerter), e]).filter(([p]) => p > 0)
      .sort((a, b) => b[0] - a[0]).slice(0, 30).map(([, e]) => e);
    if (!treffer.length) {
      liste.innerHTML = `<p class="such-leer">🔭 Nichts gefunden für „${esc(eingabe.value)}“.</p>`;
      return;
    }
    const gruppen = {};
    treffer.forEach((e) => (gruppen[e.a] = gruppen[e.a] || []).push(e));
    treffer = REIHENFOLGE.flatMap((a) => (gruppen[a] || []).slice(0, a === "item" ? 8 : 6));
    let i = 0;
    liste.innerHTML = REIHENFOLGE.filter((a) => gruppen[a]).map((a) => `
      <div class="such-gruppe">${ARTEN[a]}</div>
      ${(gruppen[a] || []).slice(0, a === "item" ? 8 : 6).map((e) => {
        const nr = i++;
        const extern = /^https?:/.test(e.u);
        return `<a class="such-treffer" role="option" data-nr="${nr}" href="${esc(extern ? e.u : BASIS + e.u.replace(/^\//, ""))}"${extern ? ' target="_blank" rel="noopener"' : ""}>
          <span class="such-titel">${markieren(e.t, woerter)}${extern ? ' <small>↗</small>' : ""}</span>
          <span class="such-ort">${esc(e.b)}</span>
          <span class="such-text">${markieren(ausschnitt(e, woerter), woerter)}</span></a>`;
      }).join("")}`).join("");
    auswahl = 0;
    markierenAuswahl();
  }

  function markierenAuswahl() {
    liste.querySelectorAll(".such-treffer").forEach((a) => {
      const an = Number(a.dataset.nr) === auswahl;
      a.classList.toggle("aktiv", an);
      if (an) a.scrollIntoView({ block: "nearest" });
    });
  }

  // ---------- Bedienung ----------
  knopf.addEventListener("click", oeffnen);
  fenster.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-zu]")) schliessen();
    const v = ev.target.closest("[data-vorschlag]");
    if (v) { eingabe.value = v.dataset.vorschlag; eingabe.focus(); zeigen(); }
  });
  liste.addEventListener("mousemove", (ev) => {
    const a = ev.target.closest(".such-treffer");
    if (a && Number(a.dataset.nr) !== auswahl) { auswahl = Number(a.dataset.nr); markierenAuswahl(); }
  });
  liste.addEventListener("click", (ev) => {
    const a = ev.target.closest(".such-treffer");
    if (a && a.target !== "_blank" && a.getAttribute("href").includes("#")) setTimeout(schliessen, 0);
  });
  eingabe.addEventListener("input", zeigen);
  eingabe.addEventListener("keydown", (ev) => {
    const anzahl = liste.querySelectorAll(".such-treffer").length;
    if (ev.key === "ArrowDown" && anzahl) { ev.preventDefault(); auswahl = (auswahl + 1) % anzahl; markierenAuswahl(); }
    else if (ev.key === "ArrowUp" && anzahl) { ev.preventDefault(); auswahl = (auswahl - 1 + anzahl) % anzahl; markierenAuswahl(); }
    else if (ev.key === "Enter") {
      const a = liste.querySelector(`.such-treffer[data-nr="${auswahl}"]`);
      if (a) { ev.preventDefault(); a.click(); }
    }
  });
  document.addEventListener("keydown", (ev) => {
    if (!fenster.hidden && ev.key === "Escape") { ev.preventDefault(); schliessen(); return; }
    const imFeld = /input|textarea|select/i.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
    if (fenster.hidden && ((ev.key === "/" && !imFeld) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k"))) {
      ev.preventDefault();
      oeffnen();
    }
  });

  // Direktaufruf: lunarversum.de/?suche=onyxia
  const q = new URLSearchParams(location.search).get("suche");
  if (q) { oeffnen(); eingabe.value = q; laden().then(zeigen); }
})();
