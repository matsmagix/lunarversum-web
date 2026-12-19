// ✨ Effekte & kleine Spielereien im Lunarversum
(function () {
  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const maus = window.matchMedia("(pointer: fine)").matches;

  // ---------- Mond folgt leicht der Maus ----------
  const buehne = document.querySelector(".mond-buehne");
  if (buehne && maus && !ruhig) {
    window.addEventListener("mousemove", (e) => {
      buehne.style.setProperty("--px", ((e.clientX / innerWidth - 0.5) * 24).toFixed(1) + "px");
      buehne.style.setProperty("--py", ((e.clientY / innerHeight - 0.5) * 18).toFixed(1) + "px");
    });
  }

  // ---------- Lichtschein auf den Kacheln ----------
  document.addEventListener("mousemove", (e) => {
    const k = e.target.closest && e.target.closest(".kachel");
    if (!k) return;
    const r = k.getBoundingClientRect();
    k.style.setProperty("--mx", (e.clientX - r.left) + "px");
    k.style.setProperty("--my", (e.clientY - r.top) + "px");
  });

  // ---------- Echte Mondphase von heute ----------
  const PERIODE = 29.530588853;
  const NEUMOND = Date.UTC(2000, 0, 6, 18, 14) / 864e5;       // bekannter Neumond
  const alter = ((Date.now() / 864e5 - NEUMOND) % PERIODE + PERIODE) % PERIODE;
  const anteil = alter / PERIODE;                               // 0 = Neumond, 0.5 = Vollmond
  const hell = Math.round((1 - Math.cos(2 * Math.PI * anteil)) / 2 * 100);
  const PHASEN = [
    ["🌑", "Neumond"], ["🌒", "Zunehmende Sichel"], ["🌓", "Erstes Viertel"], ["🌔", "Zunehmender Mond"],
    ["🌕", "Vollmond"], ["🌖", "Abnehmender Mond"], ["🌗", "Letztes Viertel"], ["🌘", "Abnehmende Sichel"],
  ];
  const heute = PHASEN[Math.round(anteil * 8) % 8];
  const pille = document.getElementById("mondphase");
  if (pille) pille.textContent = `${heute[0]} Heute: ${heute[1]} · ${hell} % beleuchtet`;

  // Dunkle Scheibe verschieben: t = 0..1 (0/1 = Neumond, 0.5 = Vollmond)
  const phase = document.getElementById("phase");
  function phaseZeigen(t) {
    if (!phase) return;
    const x = t <= 0.5 ? -t * 2 * 104 : (1 - t) * 2 * 104;     // Prozent der Mondbreite
    phase.style.setProperty("--phase", (Math.abs(x) > 103 ? (x < 0 ? -140 : 140) : x) + "%");
  }
  // Klick auf den Mond: durch die acht Phasen schalten
  const mond = document.getElementById("mond");
  let schritt = 4;                                               // startet als Vollmond
  const gruss = document.getElementById("gruss");
  function weiter() {
    schritt = (schritt + 1) % 8;
    phaseZeigen(schritt / 8);
    if (gruss) gruss.textContent = PHASEN[schritt][0] + " " + PHASEN[schritt][1];
    funken(mond);
  }
  if (mond) {
    mond.addEventListener("click", weiter);
    mond.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); weiter(); } });
  }
  if (pille) pille.addEventListener("click", () => {
    schritt = Math.round(anteil * 8) % 8;
    phaseZeigen(anteil);
    if (gruss) gruss.textContent = "So sieht der Mond heute aus ✨";
  });

  // ---------- Begrüßung nach Tageszeit ----------
  if (gruss) {
    const h = new Date().getHours();
    const text = h < 5 ? "🦉 Noch wach? Schöne Nacht!" : h < 11 ? "☕ Guten Morgen!" : h < 17 ? "☀️ Schönen Tag!" : h < 22 ? "🌆 Guten Abend!" : "🌙 Gute Nacht!";
    gruss.textContent = text + " Klick auf den Mond";
  }

  // ---------- Klick in den Himmel = Sternschnuppe ----------
  function funken(ziel) {
    if (ruhig || !ziel) return;
    const r = ziel.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const f = document.createElement("span");
      f.className = "funke";
      f.style.left = (r.left + r.width / 2) + "px";
      f.style.top = (r.top + r.height / 2) + "px";
      const w = Math.random() * Math.PI * 2, d = r.width / 2 + 20 + Math.random() * 60;
      f.style.setProperty("--dx", Math.cos(w) * d + "px");
      f.style.setProperty("--dy", Math.sin(w) * d + "px");
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 800);
    }
  }
  document.addEventListener("click", (e) => {
    if (ruhig || e.target.closest("a, button, input, iframe, .kachel, .mond, header, .buehne")) return;
    const s = document.createElement("span");
    s.className = "klick-stern";
    s.style.left = e.clientX + "px";
    s.style.top = e.clientY + "px";
    s.style.setProperty("--w", (-20 - Math.random() * 30) + "deg");
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  });

  // ---------- Geheimnis: tippe "fuchs" ----------
  let getippt = "";
  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    getippt = (getippt + (e.key || "")).toLowerCase().slice(-5);
    if (getippt === "fuchs" && !document.querySelector(".renn-fuchs")) {
      const f = document.createElement("span");
      f.className = "renn-fuchs";
      f.textContent = "🦊";
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 4600);
    }
  });
})();
