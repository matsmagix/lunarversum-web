// Live-Status des Discord-Bots auf der Kachel anzeigen
(async function () {
  const punkt = document.getElementById("bot-punkt");
  const text = document.getElementById("bot-online");
  const box = document.getElementById("bot-status");
  if (!box) return;
  try {
    const antwort = await fetch("https://bot.lunarversum.de/status.json", { cache: "no-store" });
    if (!antwort.ok) throw new Error(antwort.status);
    const s = await antwort.json();
    punkt.classList.toggle("an", !!s.online);
    text.textContent = s.online ? "Online" : "Startet …";
    const pille = (inhalt) => {
      const el = document.createElement("span");
      el.className = "pille";
      el.innerHTML = inhalt;
      box.appendChild(el);
    };
    pille(`🌍 <b>${Number(s.server) || 0}</b> Server`);
    pille(`👥 <b>${Number(s.mitglieder) || 0}</b> Mitglieder`);
  } catch (e) {
    text.textContent = "Status gerade nicht erreichbar";
  }
})();

// Twitch-Kachel: zeigen, wie viele Empfehlungen gerade live sind
(async function () {
  const etikett = document.getElementById("twitch-etikett");
  if (!etikett) return;
  try {
    const r = await fetch("https://bot.lunarversum.de/twitch.json", { cache: "no-store" });
    const j = await r.json();
    const live = (j.kanaele || []).filter((k) => k.live).length;
    if (live) { etikett.textContent = "🔴 " + live + " live"; etikett.classList.add("an"); }
  } catch (e) { /* Kachel bleibt einfach wie sie ist */ }
})();
