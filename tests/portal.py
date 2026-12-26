"""Prüft lokale Verweise, Navigation, Guide- und Suchdaten ohne Netzwerk."""
import argparse
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]


class Seite(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.url = "/" + path.relative_to(ROOT).as_posix()
        self.menues = {"nav": [], "footer": []}
        self.bereich = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        if tag in self.menues and "brotkrumen-pfad" not in dict(attrs).get("class", ""):
            self.bereich = tag
        for key, value in attrs:
            if key not in ("src", "href") or not value:
                continue
            url = urljoin(self.url, value)
            pruefe_ziel(url, self.url)
            if self.bereich and tag == "a":
                self.menues[self.bereich].append(url.replace("/index.html#", "/#"))

    def handle_endtag(self, tag):
        if tag == self.bereich:
            self.bereich = None


def pruefe_ziel(url, quelle):
    ziel = urlsplit(url)
    if ziel.netloc or ziel.scheme:
        return
    pfad = ROOT / unquote(ziel.path).lstrip("/")
    if pfad.is_dir():
        pfad /= "index.html"
    assert pfad.is_file(), (quelle, url)


def pruefen(bot):
    seiten = [Seite(p) for p in ROOT.rglob("*.html") if not any(
        teil.startswith(".") or teil in ("venv", "node_modules") for teil in p.relative_to(ROOT).parts)]
    vorlage = next(s.menues for s in seiten if s.url == "/index.html")
    assert all(vorlage.values())
    for seite in seiten:
        assert seite.menues == vorlage, (seite.url, seite.menues)
    index = json.loads((ROOT / "suche.json").read_bytes())["eintraege"]
    for e in index:
        pruefe_ziel(e["u"], e["t"])
    bosse = json.loads((ROOT / "forever/guides.json").read_bytes())["bosse"]
    guides = {f"/forever/{b['raid_slug']}/{b['slug']}.html" for b in bosse}
    assert guides == {e["u"] for e in index if e["a"] == "boss"}
    befehle = set(re.findall(r"/([\w-]+)", " ".join(e["t"] for e in index if e["a"] == "befehl")))
    assert bot or len(befehle) == 82, "Befehlsumfang geändert? Mit --bot abgleichen und Sollzahl aktualisieren."
    assert {"guide", "sprache", "module", "emote", "emote-umbenennen", "abzeichen", "fehlertest"} <= befehle
    if bot:
        ausgabe = subprocess.check_output([sys.executable, "-B", "-X", "utf8",
                                           str(bot / "tests/starttest.py"), "--befehle"])
        registriert = set(json.loads(ausgabe.splitlines()[-1]))
        assert registriert == befehle, registriert ^ befehle
    print(len(seiten), "Seiten,", len(guides), "Bosse,", len(index), "Treffer,", len(befehle), "Befehle")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--bot", type=Path, help="Pfad zum lokalen Bot-Repository für den Offline-Abgleich")
    pruefen(parser.parse_args().bot)
