// 🎁 Beute-Filter auf den Boss-Seiten
(function () {
  const tabelle = document.querySelector(".beute-tabelle");
  if (!tabelle) return;
  const knoepfe = document.querySelectorAll(".filter-knopf[data-kat]");
  const klasse = document.querySelector(".klasse-filter");
  const leer = document.querySelector(".beute-leer");
  let kat = "alle";
  function filtern() {
    const [ruestung, gruppe] = (klasse.value || "|").split("|");
    let sichtbar = 0;
    tabelle.querySelectorAll("tbody tr").forEach((tr) => {
      const k = tr.dataset.kat, g = tr.dataset.gruppe;
      let ok = kat === "alle" || k === kat;
      if (ok && klasse.value) {
        if (["cloth", "leather", "mail", "plate"].includes(k)) ok = k === ruestung;
        else if (k === "tier") ok = g === gruppe;
      }
      tr.hidden = !ok;
      if (ok) sichtbar++;
    });
    leer.hidden = sichtbar > 0;
    try { localStorage.setItem("lv-klasse", klasse.value); } catch (e) {}
  }
  knoepfe.forEach((b) => b.addEventListener("click", () => {
    knoepfe.forEach((x) => x.classList.toggle("aktiv", x === b));
    kat = b.dataset.kat;
    filtern();
  }));
  klasse.addEventListener("change", filtern);
  try { const k = localStorage.getItem("lv-klasse"); if (k) { klasse.value = k; filtern(); } } catch (e) {}
})();

// 🔍 Wowhead-Vorschau: lädt erst nach Zustimmung (Datenschutz), danach automatisch
(function () {
  if (!document.querySelector(".wh-link")) return;
  const hinweis = document.querySelector(".wh-hinweis");
  function laden() {
    if (window.__whGeladen) return;
    window.__whGeladen = true;
    window.whTooltips = { colorLinks: true, iconizeLinks: true, renameLinks: false };
    const s = document.createElement("script");
    s.src = "https://wow.zamimg.com/js/tooltips.js";
    s.onload = () => { try { window.$WowheadPower && window.$WowheadPower.refreshLinks(); } catch (e) {} };
    document.head.appendChild(s);
    if (hinweis) hinweis.hidden = true;
  }
  let an = false;
  try { an = localStorage.getItem("lv-wowhead") === "1"; } catch (e) {}
  if (an) laden();
  else if (hinweis) {
    hinweis.hidden = false;
    document.getElementById("wh-an").addEventListener("click", () => {
      try { localStorage.setItem("lv-wowhead", "1"); } catch (e) {}
      laden();
    });
  }
})();
