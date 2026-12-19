// 📺 Twitch-Empfehlungen: Liste + Live-Status vom Bot holen, Player erst nach Klick laden
(function () {
  const QUELLE = "https://bot.lunarversum.de/twitch.json";
  const raster = document.getElementById("streamer");
  const leer = document.getElementById("leer");
  const liveZahl = document.getElementById("live-zahl");
  const aktualisiert = document.getElementById("aktualisiert");
  let filter = "alle";
  let daten = [];

  const el = (tag, klasse, text) => {
    const e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  function karte(k) {
    const a = el("article", "kachel streamer" + (k.live ? " ist-live" : ""));
    const bild = el("div", "streamer-bild");
    if (k.live) {
      bild.classList.add("offline");   // gleicher Hintergrund, falls kein Vorschaubild kommt
      if (k.vorschau) {
        const img = el("img"); img.src = k.vorschau; img.alt = ""; img.loading = "lazy";
        img.onerror = () => img.remove();
        bild.appendChild(img);
      }
      const live = el("span", "live-abzeichen", "LIVE");
      bild.appendChild(live);
      bild.appendChild(el("span", "zuschauer", "👁 " + Number(k.zuschauer || 0).toLocaleString("de-DE")));
    } else {
      bild.classList.add("offline");
      bild.appendChild(el("span", "offline-text", "💤 Gerade offline"));
    }
    a.appendChild(bild);

    const kopf = el("div", "streamer-kopf");
    const av = el("div", "streamer-avatar");
    if (k.bild) { const i = el("img"); i.src = k.bild; i.alt = ""; i.loading = "lazy"; av.appendChild(i); }
    else av.textContent = (k.name || "?").charAt(0).toUpperCase();
    kopf.appendChild(av);
    const namen = el("div");
    namen.appendChild(el("h3", "", k.name));
    if (k.live && k.spiel) namen.appendChild(el("div", "spiel", "🎮 " + k.spiel));
    kopf.appendChild(namen);
    a.appendChild(kopf);

    if (k.live && k.titel) a.appendChild(el("p", "stream-titel", k.titel));
    if (k.text) a.appendChild(el("p", "streamer-text", k.text));

    const knoepfe = el("div", "streamer-knoepfe");
    if (k.live) {
      const b = el("button", "knopf-haupt", "▶ Hier ansehen");
      b.type = "button";
      b.onclick = () => abspielen(k);
      knoepfe.appendChild(b);
    }
    const link = el("a", "knopf-leise", "Auf Twitch öffnen ↗");
    link.href = "https://www.twitch.tv/" + encodeURIComponent(k.login);
    link.target = "_blank"; link.rel = "noopener";
    knoepfe.appendChild(link);
    a.appendChild(knoepfe);
    return a;
  }

  function zeigen() {
    raster.replaceChildren();
    const liste = daten.filter((k) => filter === "alle" || k.live);
    liste.forEach((k, i) => {
      const c = karte(k);
      c.style.animationDelay = (i * 0.06) + "s";
      raster.appendChild(c);
    });
    const live = daten.filter((k) => k.live).length;
    liveZahl.textContent = live ? "(" + live + ")" : "";
    leer.hidden = liste.length > 0;
    if (!liste.length) leer.textContent = filter === "live" ? "Gerade ist niemand live – schau später nochmal vorbei. 🌙" : "Noch keine Empfehlungen eingetragen.";
  }

  async function laden() {
    try {
      const r = await fetch(QUELLE, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      daten = j.kanaele || [];
      zeigen();
      aktualisiert.textContent = "Aktualisiert " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      if (!daten.length) {
        raster.replaceChildren();
        leer.hidden = false;
        leer.textContent = "Die Liste ist gerade nicht erreichbar. Versuch es gleich nochmal. 🌙";
      }
    }
  }

  // Player (Twitch wird erst geladen, wenn man ausdrücklich klickt)
  const buehne = document.getElementById("buehne");
  const player = document.getElementById("player");
  function abspielen(k) {
    document.getElementById("buehne-titel").textContent = "🔴 " + k.name + (k.titel ? " – " + k.titel : "");
    const host = location.hostname || "lunarversum.de";
    const f = document.createElement("iframe");
    f.src = "https://player.twitch.tv/?channel=" + encodeURIComponent(k.login) + "&parent=" + encodeURIComponent(host) + "&muted=false";
    f.allowFullscreen = true;
    f.setAttribute("allow", "autoplay; fullscreen");
    player.replaceChildren(f);
    buehne.hidden = false;
    buehne.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.getElementById("buehne-zu").onclick = () => { player.replaceChildren(); buehne.hidden = true; };

  document.querySelectorAll(".filter-knopf").forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll(".filter-knopf").forEach((x) => x.classList.toggle("aktiv", x === b));
      filter = b.dataset.filter;
      zeigen();
    };
  });

  laden();
  setInterval(laden, 60000);   // jede Minute neuen Live-Status holen
})();
