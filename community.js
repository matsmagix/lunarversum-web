// 🌙 Community-Seiten: Stream-Plan, Roadmap, Neu bei fuechslein, Clip des Monats
// Die Daten kommen live vom Bot (bot.lunarversum.de).
(function () {
  const BOT = "https://bot.lunarversum.de";
  const seite = document.body.dataset.seite;
  const ziel = document.getElementById("cm-inhalt");
  if (!seite || !ziel) return;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>");
  const TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

  async function laden(pfad) {
    const r = await fetch(BOT + pfad, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  function fehler(text) {
    ziel.innerHTML = `<p class="cm-leer">${text || "😴 Der Bot ist gerade nicht erreichbar – versuch es später nochmal."}</p>`;
  }
  function nichtVerbunden() {
    fehler("🔌 Hier ist noch kein Discord-Server verbunden.");
  }

  // ---------- 📅 Stream-Plan ----------
  function dauerText(ms) {
    const min = Math.round(ms / 60000);
    if (min < 1) return "jetzt";
    if (min < 60) return `in ${min} Min.`;
    const h = Math.floor(min / 60), t = Math.floor(h / 24);
    if (t >= 1) return `in ${t} ${t === 1 ? "Tag" : "Tagen"}`;
    return `in ${h} Std. ${min % 60} Min.`;
  }
  async function streamplan() {
    const d = await laden("/webseite/streamplan.json");
    if (!d.verbunden) return nichtVerbunden();
    const twitch = d.twitch ? `https://twitch.tv/${encodeURIComponent(d.twitch)}` : "";
    if (!d.streams.length) {
      ziel.innerHTML = `<p class="cm-leer">📭 Gerade ist kein Stream geplant.${twitch ? ` Schau trotzdem mal auf <a href="${twitch}" target="_blank" rel="noopener">Twitch</a> vorbei!` : ""}</p>`;
      return;
    }
    const naechster = d.streams[0], wann = new Date(naechster.wann);
    const box = document.getElementById("cm-naechster");
    box.hidden = false;
    const zeichnen = () => {
      box.innerHTML = `<div class="cm-etikett">⏰ Nächster Stream ${dauerText(wann - new Date())}</div>
        <h2>🎮 ${esc(naechster.spiel)}</h2>${naechster.titel ? `<p>${esc(naechster.titel)}</p>` : ""}
        <p class="cm-zeit">${TAGE[wann.getDay()]}, ${wann.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })} · ${wann.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr</p>
        ${twitch ? `<a class="knopf-haupt" href="${twitch}" target="_blank" rel="noopener">🟣 Zum Kanal</a>` : ""}`;
    };
    zeichnen();
    setInterval(zeichnen, 30000);
    const tage = {};
    d.streams.forEach((s) => {
      const w = new Date(s.wann);
      const k = `${TAGE[w.getDay()]}, ${w.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}`;
      (tage[k] = tage[k] || []).push(s);
    });
    ziel.innerHTML = Object.entries(tage).map(([tag, liste]) => `
      <div class="cm-tag"><h3>${tag}</h3>${liste.map((s) => `
        <div class="cm-stream"><span class="cm-uhr">${new Date(s.wann).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>
          <div><b>${esc(s.spiel)}</b>${s.woechentlich ? ' <span title="jede Woche">🔁</span>' : ""}${s.titel ? `<small>${esc(s.titel)}</small>` : ""}</div></div>`).join("")}
      </div>`).join("");
  }

  // ---------- 💡 Roadmap ----------
  function ideeKarte(x) {
    return `<div class="cm-idee"><p>${esc(x.text)}</p>
      ${x.antwort ? `<p class="cm-antwort">💬 ${esc(x.antwort)}</p>` : ""}
      <div class="cm-stimmen">👍 ${x.ja} · 👎 ${x.nein} <span>#${x.id}</span></div></div>`;
  }
  async function roadmap() {
    const d = await laden("/webseite/ideen.json");
    if (!d.verbunden) return nichtVerbunden();
    const spalte = (titel, liste, leer) => `<div class="cm-spalte"><h3>${titel} <span>${liste.length}</span></h3>
      ${liste.map(ideeKarte).join("") || `<p class="cm-leer klein">${leer}</p>`}</div>`;
    ziel.innerHTML = spalte("🛠️ In Arbeit", d.arbeit, "Gerade nichts in Arbeit.") +
      spalte("📌 Geplant", d.geplant, "Noch nichts geplant.") + spalte("✅ Fertig", d.fertig, "Noch nichts fertig.");
    const beliebt = document.getElementById("cm-beliebt");
    if (beliebt && d.beliebt.length) {
      beliebt.innerHTML = `<h2 class="cm-unter">🔥 Beliebteste neue Ideen</h2><div class="cm-raster">${d.beliebt.map(ideeKarte).join("")}</div>`;
    }
  }

  // ---------- 📢 Neu bei fuechslein ----------
  async function neu() {
    const d = await laden("/patchnotes.json");
    const held = document.querySelector(".held p");
    if (held && d.version) held.insertAdjacentHTML("beforeend", ` <br><b>Aktuelle Version: ${esc(d.version)}</b>`);
    ziel.innerHTML = d.updates.map((u) => {
      const datum = /^\d{4}-\d{2}-\d{2}/.test(u.id) ? new Date(u.id.slice(0, 10)).toLocaleDateString("de-DE") : esc(u.id);
      const version = u.version ? `<span class="cm-version">v${esc(u.version)}</span>` : "";
      return `<article class="cm-update"><div class="cm-datum">${version}${datum}</div><h2>${esc(u.titel)}</h2>
        <ul>${u.punkte.map((p) => `<li>${md(p)}</li>`).join("")}</ul></article>`;
    }).join("") || '<p class="cm-leer">Noch keine Neuigkeiten.</p>';
  }

  // ---------- 🎬 Clip des Monats ----------
  function clipKarte(c, gross) {
    const bild = c.bild ? `<img src="${BOT}${esc(c.bild)}" alt="" loading="lazy">` : '<div class="cm-kein-bild">🎬</div>';
    return `<a class="cm-clip${gross ? " gross" : ""}" href="${esc(c.url)}" target="_blank" rel="noopener">
      <div class="cm-bild">${bild}<span class="cm-sterne">⭐ ${c.sterne}</span></div>
      <div class="cm-text">${c.monat ? `<span class="cm-etikett">${esc(c.monat)}</span>` : ""}<b>${esc(c.titel)}</b>
      <small>geclippt von ${esc(c.von || "?")} bei ${esc(c.streamer)}</small></div></a>`;
  }
  async function clips() {
    const d = await laden("/webseite/clips.json");
    if (!d.verbunden) return nichtVerbunden();
    const sieger = document.getElementById("cm-sieger");
    if (d.gewinner.length) {
      sieger.innerHTML = `<h2 class="cm-unter">🏆 Aktueller Clip des Monats</h2>${clipKarte(d.gewinner[0], true)}`;
    }
    let html = "";
    if (d.stand.length) {
      html += `<h2 class="cm-unter">📈 Zwischenstand ${esc(d.monat)}</h2><div class="cm-raster">${d.stand.map((c) => clipKarte(c)).join("")}</div>`;
    }
    if (d.gewinner.length > 1) {
      html += `<h2 class="cm-unter">🗂️ Bisherige Sieger</h2><div class="cm-raster">${d.gewinner.slice(1).map((c) => clipKarte(c)).join("")}</div>`;
    }
    ziel.innerHTML = html || (d.gewinner.length ? "" : '<p class="cm-leer">🎬 Noch kein Clip des Monats – die Abstimmung läuft auf Discord!</p>');
  }

  const aktionen = { streamplan, roadmap, neu, clips };
  (aktionen[seite] || (() => {}))().catch(() => fehler());
})();
