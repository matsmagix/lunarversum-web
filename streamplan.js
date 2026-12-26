// Termine haben nur Startzeiten. Twitch meldet den Kanalstatus unabhängig davon.
(() => {
  const box = document.getElementById("cm-naechster");
  const liste = document.getElementById("cm-inhalt");
  const status = document.getElementById("cm-status");
  const format = optionen => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", ...optionen });
  const tag = format({ weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
  const zeit = format({ hour: "2-digit", minute: "2-digit" });
  let plan, live, laedt = false;

  function element(eltern, typ, klasse, text) {
    const el = document.createElement(typ);
    el.className = klasse;
    el.textContent = text;
    eltern.append(el);
    return el;
  }

  function anzeigen() {
    if (!plan) return;
    const jetzt = Date.now();
    const termine = plan.streams.filter(s => s.start > jetzt - 3 * 3600000);
    const naechster = termine.find(s => s.start > jetzt);
    const kanalFokussiert = box.contains(document.activeElement);
    box.hidden = !naechster && !live;
    box.replaceChildren();
    if (live) element(box, "p", "cm-etikett", "🔴 Jetzt live auf Twitch · " + plan.twitch);
    if (naechster) {
      const min = Math.ceil((naechster.start - jetzt) / 60000);
      const dauer = min < 60 ? min + " Min." : Math.floor(min / 60) + " Std. " + min % 60 + " Min.";
      element(box, "div", "cm-etikett", "⏰ Nächster Stream in " + dauer);
      element(box, "h2", "", naechster.spiel);
      if (naechster.titel) element(box, "p", "", naechster.titel);
      element(box, "p", "cm-zeit", tag.format(naechster.start) + " · " + zeit.format(naechster.start) + " Uhr");
    }
    if (plan.twitch && !box.hidden) {
      const link = element(box, "a", "knopf-haupt", "🟣 Zum Kanal");
      link.href = "https://www.twitch.tv/" + encodeURIComponent(plan.twitch);
      link.target = "_blank";
      link.rel = "noopener";
      if (kanalFokussiert) link.focus({ preventScroll: true });
    }
    liste.replaceChildren();
    if (!termine.length) element(liste, "p", "cm-leer", plan.verbunden ?
      "Zurzeit stehen keine Termine im Plan." : "Hier ist noch kein Discord-Server verbunden.");
    let gruppe, datum;
    for (const s of termine) {
      if (datum !== tag.format(s.start)) {
        datum = tag.format(s.start);
        gruppe = element(liste, "div", "cm-tag", "");
        element(gruppe, "h3", "", datum);
      }
      const zeile = element(gruppe, "div", "cm-stream", "");
      element(zeile, "span", "cm-uhr", zeit.format(s.start));
      const info = element(zeile, "div", "", "");
      element(info, "b", "", s.spiel + (s.woechentlich ? " 🔁" : ""));
      if (s.titel) element(info, "small", "", s.titel);
      if (s.start <= jetzt) element(info, "small", "", "Geplante Startzeit vorbei");
    }
  }

  async function abrufen(pfad) {
    const r = await fetch("https://bot.lunarversum.de" + pfad, {
      cache: "no-store", signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.json();
  }

  async function aktualisieren() {
    if (laedt || document.hidden) return;
    laedt = true;
    try {
      const daten = await abrufen("/webseite/streamplan.json");
      const streams = (daten.verbunden ? daten.streams : [])
        .map(s => ({ ...s, start: Date.parse(s.wann) }))
        .filter(s => Number.isFinite(s.start)).sort((a, b) => a.start - b.start);
      if (daten.twitch !== plan?.twitch) live = false;
      plan = { ...daten, streams };
      status.textContent = "";
      anzeigen();
      if (plan.twitch) {
        try {
          const kanal = await abrufen("/twitch.json");
          live = kanal.aktiv && kanal.kanaele.some(k => k.login === plan.twitch.toLowerCase() && k.live === true);
        } catch { live = false; status.textContent = "Twitch-Status momentan nicht verfügbar."; }
      }
    } catch {
      live = false;
      if (!plan) liste.replaceChildren();
      status.textContent = (plan ? "Letzter bekannter Plan. " : "") + "Abruf fehlgeschlagen. Neuer Versuch in einer Minute.";
    } finally {
      laedt = false;
      anzeigen();
    }
  }

  setInterval(anzeigen, 30000);
  setInterval(aktualisieren, 60000);
  document.addEventListener("visibilitychange", aktualisieren);
  aktualisieren();
})();
