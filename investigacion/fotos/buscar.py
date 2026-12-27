"""Reintenta los pendientes en Commons. Solo genera pistas, sin aprobar ni descargar fotos."""
import argparse
import csv
import hashlib
import json
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

AGENTE = "LaLiguillaCatalogo/1.0 (https://github.com/Miwue11/Mister-Juego)"
BASE = Path(__file__).resolve().parent


def consultar(parametros, cache):
    url = "https://commons.wikimedia.org/w/api.php?" + urlencode({
        "action": "query", "format": "json", "maxlag": 5, **parametros
    })
    ruta = cache / (hashlib.sha256(url.encode()).hexdigest() + ".json")
    if ruta.exists() and time.time() - ruta.stat().st_mtime < 7 * 86400:
        return json.loads(ruta.read_text(encoding="utf-8"))
    for intento in range(3):
        time.sleep(1.5 * 2**intento)
        try:
            with urlopen(Request(url, headers={"User-Agent": AGENTE}), timeout=30) as r:
                datos = json.load(r)
            if "error" in datos:
                raise ValueError(datos["error"]["code"])
            respuesta = datos.get("query", {})
            ruta.write_text(json.dumps(respuesta), encoding="utf-8")
            return respuesta
        except HTTPError as exc:
            if exc.code == 429:
                raise SystemExit("Límite de Commons. Reanuda más tarde. Se conserva la caché.")
            if exc.code < 500 or intento == 2:
                raise
            time.sleep(int(exc.headers.get("Retry-After", "5")))
        except (URLError, TimeoutError, ValueError):
            if intento == 2:
                raise


def pistas(nombre, club, cache):
    # Primero se limita por club. Las coincidencias amplias exigen descartar homónimos.
    for termino in [f'"{nombre}" "{club}"', f'"{nombre}"']:
        respuesta = consultar({
            "generator": "search", "gsrnamespace": 6, "gsrlimit": 10,
            "gsrsearch": termino, "prop": "imageinfo", "iiprop": "url|size|extmetadata",
            "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl|ImageDescription|Restrictions"
        }, cache)
        paginas = respuesta.get("pages", {})
        if paginas:
            return list(paginas.values())
    return []


def ejecutar():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--club")
    parser.add_argument("--catalogo", type=Path, default=BASE / "catalogo.csv")
    parser.add_argument("--destino", type=Path, default=Path.home() / ".liguilla-fotos")
    args = parser.parse_args()
    cache = args.destino / "cache"
    cache.mkdir(parents=True, exist_ok=True)
    fallos = 0
    with args.catalogo.open(encoding="utf-8-sig", newline="") as archivo:
        for fila in csv.DictReader(archivo):
            if fila["ficha"] or (args.club and args.club != fila["club"]):
                continue
            if not fila["id"].isascii() or not fila["id"].isdigit():
                raise ValueError("ID inválido")
            try:
                resultados = pistas(fila["nombre"], fila["club"], cache)
            except (URLError, TimeoutError, ValueError) as error:
                print(fila["nombre"], "consulta incompleta", error)
                fallos += 1
                continue
            # Los metadatos de terceros son datos sin sanear. No insertar como HTML.
            registro = {"id": fila["id"], "nombre": fila["nombre"], "publicable": False,
                        "consulta": time.time(), "pistas": resultados}
            ruta = args.destino / (fila["id"] + ".json")
            ruta.write_text(json.dumps(registro, ensure_ascii=False), encoding="utf-8")
            print(fila["nombre"], len(resultados))
    if fallos:
        raise SystemExit(f"{fallos} jugadores con consultas incompletas")


if __name__ == "__main__":
    ejecutar()
