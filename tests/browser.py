"""Portal mit lokal ausgelieferten Dateien und simulierten API-Antworten prüfen."""
import base64
import json
import os
from datetime import datetime, timezone
from urllib.parse import parse_qs, unquote, urlsplit

from playwright.sync_api import sync_playwright, expect
from portal import ROOT

URL = "http://127.0.0.1:8000"


def pruefen(browser, breite):
    ctx = browser.new_context(viewport={"width": breite, "height": 850}, timezone_id="America/New_York")
    page = ctx.new_page()
    page.set_default_timeout(4000)
    fehler, regionen, anfragen = [], [], []
    page.on("pageerror", lambda e: fehler.append(str(e)))
    page.on("console", lambda m: fehler.append(m.text) if m.type == "error" else None)
    plan = {"verbunden": True, "twitch": "Mats", "streams": [
        {"wann": "2026-12-26T14:00:00+01:00", "spiel": "Später"},
        {"wann": "2026-12-26T12:00:00+01:00", "spiel": "Früh", "woechentlich": True},
        {"wann": "ungültig", "spiel": "Fehler"}]}
    twitch = {"aktiv": True, "kanaele": [{"login": "mats", "live": False}]}

    def antwort(route):
        url = urlsplit(route.request.url)
        if url.hostname == "127.0.0.1":
            path = (ROOT / unquote(url.path[1:] or "index.html")).resolve()
            assert path.is_relative_to(ROOT) and path.is_file(), path
            return route.fulfill(path=path)
        if url.hostname != "bot.lunarversum.de":
            return route.fulfill(body="", status=200)
        daten = {"/webseite/streamplan.json": plan, "/twitch.json": twitch}.get(url.path, {})
        q = parse_qs(url.query)
        if url.path == "/wow/charakter":
            anfragen.append(q["name"][0])
            daten = dict(name=q["name"][0], klasse="Mage", ausruestung=[], region=q["region"][0])
        if url.path == "/wow/items":
            regionen.append(q["region"][0])
            daten = {i: dict(platz="WRIST", art="cloth", w={"int": 12}) for i in q["ids"][0].split(",")}
        route.fulfill(json=daten, headers={"Access-Control-Allow-Origin": "*"})

    ctx.route("**/*", antwort)
    page.clock.install(time=datetime(2026, 12, 26, 10, 59, 35, tzinfo=timezone.utc))
    l = page.locator

    def layout():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (page.url, breite)

    page.goto(URL + "/")
    layout()
    l(".such-knopf").click()
    l(".such-box input").fill("emote-umbenennen")
    expect(l(".such-liste")).to_contain_text("/emote-umbenennen")
    page.goto(URL + "/forever/raidplaner.html")
    l("#p-name").fill("Eigener")
    l("#p-name").press("Enter")
    def lesen():
        return page.evaluate("localStorage.getItem('lv-raidplan')")

    original = lesen()
    fremd = json.loads(original)
    fremd["kader"][0]["name"] = "Gäste"
    link = "#plan=" + base64.urlsafe_b64encode(json.dumps(fremd).encode()).decode().rstrip("=")
    page.goto(URL + "/forever/raidplaner.html" + link)
    expect(l("#p-kader")).to_contain_text("Gäste")
    layout()
    l("#p-gruppen-knopf").click()
    page.once("dialog", lambda d: d.dismiss())
    l("#p-uebernehmen").click()
    assert lesen() == original
    l("#p-zurueck").click()
    expect(l("#p-kader")).to_contain_text("Eigener")
    page.evaluate("hash => location.hash = hash", "#plan=kaputt")
    expect(l("#p-hinweis")).to_contain_text("ungültig")
    assert lesen() == original
    page.evaluate("hash => location.hash = hash", link)
    page.evaluate("""() => {
        window.speichern = Storage.prototype.setItem;
        Storage.prototype.setItem = () => { throw Error("voll"); };
    }""")
    page.once("dialog", lambda d: d.accept())
    l("#p-uebernehmen").click()
    expect(l("#p-hinweis")).to_contain_text("Speichern nicht möglich")
    expect(l("#p-vorschau")).to_be_visible()
    assert lesen() == original
    page.evaluate("() => {Storage.prototype.setItem = window.speichern;}")
    page.once("dialog", lambda d: d.accept())
    l("#p-uebernehmen").click()
    assert json.loads(lesen()) == fremd and "#" not in page.url
    page.goto(URL + "/stream-plan.html")
    box = l("#cm-naechster")
    expect(box).to_contain_text("12:00")
    layout()
    page.clock.fast_forward(31000)
    expect(box).to_contain_text("Später")
    expect(l("#cm-inhalt")).to_contain_text("Startzeit vorbei")
    twitch["kanaele"][0]["live"] = True
    plan["streams"][0]["spiel"] = "Aktualisiert"
    page.clock.fast_forward(60000)
    expect(box).to_contain_text("Jetzt live")
    expect(box).to_contain_text("Aktualisiert")
    plan["streams"] = None
    page.clock.fast_forward(60000)
    expect(l("#cm-status")).to_contain_text("Abruf fehlgeschlagen")
    expect(box).to_contain_text("Aktualisiert")
    plan.update(verbunden=False, streams=[], twitch="")
    page.clock.fast_forward(60000)
    expect(l("#cm-inhalt")).to_contain_text("kein Discord-Server")
    expect(box).to_be_hidden()

    page.goto(URL + "/forever/onyxias-lair/onyxia.html")
    l(".char-box summary").click()
    expect(l("#char-name")).to_be_visible()
    layout()
    assert not anfragen
    # Ein verspäteter Server ignoriert den Abbruch absichtlich.
    langsam = """() => {
      const holen = window.fetch;
      window.fetch = (url, opts) => url.includes("name=Langsam") ?
        new Promise(resolve => window.spaet = () => resolve(Response.json({name:"Alt", ausruestung:[]}))) :
        holen(url, opts);
    }"""
    page.evaluate(langsam)

    def vergleichen(name, region):
        l("#char-name").fill(name)
        l("#char-nachname").fill("Test")
        l("#char-region").select_option(region)
        l(".char-form button").click()

    vergleichen("Langsam", "eu")
    vergleichen("Neu", "us")
    expect(l(".char-titel")).to_contain_text("Neu")
    page.evaluate("spaet()")
    expect(l(".char-titel")).to_contain_text("Neu")
    l("#char-weg").click()
    vergleichen("Europa", "eu")
    expect(l(".char-titel")).to_contain_text("Europa")
    assert regionen == ["us", "eu"], regionen
    layout()
    l("#char-neu").click()
    expect(l(".char-meldung")).to_be_hidden()
    assert regionen == ["us", "eu"], regionen
    page.reload()
    page.evaluate(langsam)
    l(".char-box summary").click()
    expect(l("#char-name")).to_have_value("Europa")
    assert len(anfragen) == 3
    vergleichen("Langsam", "eu")
    l("#char-weg").click()
    page.evaluate("spaet()")
    assert page.evaluate("localStorage.getItem('lv-char')") is None
    expect(l(".char-info")).to_be_hidden()
    page.goto(URL + "/twitch.html#konto")
    expect(l("#konto .knopf-haupt")).to_have_attribute("href", "https://bot.lunarversum.de/dashboard/profil")
    l("#konto summary").click()
    for begriff in ("!annehmen", "LunarCoins", "!kaufen 1", "!tipp 42", "@FuechsleinBot", "!ki vergiss"):
        expect(l("#konto details")).to_contain_text(begriff)
    layout()
    for pfad in ("roadmap.html", "neu.html", "clips.html", "news.html", "datenschutz.html", "forever/index.html"):
        page.goto(URL + "/" + pfad)
    assert not fehler, fehler
    ctx.close()
    print("Browser OK", breite)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL"))
        for breite in (1280, 390):
            pruefen(browser, breite)
        browser.close()
