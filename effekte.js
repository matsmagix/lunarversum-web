// 🔍 Suche nachladen (suche.js liegt im selben Ordner wie diese Datei)
(function () {
  const s = document.currentScript;
  if (!s || document.querySelector("script[data-suche]")) return;
  const t = document.createElement("script");
  t.src = s.src.replace(/effekte\.js(\?.*)?$/, "suche.js");
  t.dataset.suche = "1";
  document.head.appendChild(t);
})();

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

  // ---------- Mondschatten: echter Verlauf mit Sichel/Halbmond/Dreiviertelmond ----------
  // t = 0..1 (0/1 = Neumond, 0.25 = erstes Viertel, 0.5 = Vollmond, 0.75 = letztes Viertel)
  function schattenPfad(t) {
    t = ((t % 1) + 1) % 1;
    const rx = Math.abs(Math.cos(2 * Math.PI * t)) * 50;
    if (Math.abs(t - 0.5) < 0.004) return "";                       // Vollmond: kein Schatten
    if (t < 0.5) {                                                  // zunehmend: Schatten links
      const s = t < 0.25 ? 0 : 1;
      return `M50,0 A50,50 0 0 0 50,100 A${rx.toFixed(2)},50 0 0 ${s} 50,0 Z`;
    }
    const s = t < 0.75 ? 0 : 1;                                     // abnehmend: Schatten rechts
    return `M50,0 A50,50 0 0 1 50,100 A${rx.toFixed(2)},50 0 0 ${s} 50,0 Z`;
  }
  const NS = "http://www.w3.org/2000/svg";
  const schatten = [];
  document.querySelectorAll("[data-mondphase]").forEach((ziel, i) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", "mondschatten");
    svg.setAttribute("aria-hidden", "true");
    const weich = ziel.dataset.mondphase === "gross" ? 1.6 : 0.8;
    svg.innerHTML = `<defs><filter id="weich${i}" x="-10%" y="-10%" width="120%" height="120%">` +
      `<feGaussianBlur stdDeviation="${weich}"/></filter></defs>` +
      `<path filter="url(#weich${i})" fill="rgba(6,9,24,.9)"/>`;
    ziel.insertBefore(svg, ziel.firstChild);
    schatten.push(svg.querySelector("path"));
  });
  let aktuellT = 0.5;
  function phaseSetzen(t) {
    const d = schattenPfad(t);
    schatten.forEach((p) => p.setAttribute("d", d));
    aktuellT = t;
  }
  function phaseZeigen(ziel, dauer = 1400) {
    if (ruhig || !dauer) { phaseSetzen(ziel); return; }
    const start = aktuellT, weg = ((ziel - start) % 1 + 1) % 1;     // immer vorwärts durch die Phasen
    const t0 = performance.now();
    function schritt(jetzt) {
      const f = Math.min(1, (jetzt - t0) / dauer);
      const glatt = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      phaseSetzen(start + weg * glatt);
      if (f < 1) requestAnimationFrame(schritt);
    }
    requestAnimationFrame(schritt);
  }
  phaseSetzen(0.5);
  setTimeout(() => phaseZeigen(anteil, 2200), 600);                 // beim Laden: vom Vollmond zur echten Phase

  // Klick auf den Mond: durch die acht Phasen schalten
  const mond = document.getElementById("mond");
  let schritt = Math.round(anteil * 8) % 8;
  const gruss = document.getElementById("gruss");
  function weiter() {
    schritt = (schritt + 1) % 8;
    phaseZeigen(schritt / 8, 900);
    if (gruss) gruss.textContent = PHASEN[schritt][0] + " " + PHASEN[schritt][1];
    funken(mond);
  }
  if (mond) {
    mond.addEventListener("click", weiter);
    mond.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); weiter(); } });
  }
  if (pille) pille.addEventListener("click", () => {
    schritt = Math.round(anteil * 8) % 8;
    phaseZeigen(anteil, 1200);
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
