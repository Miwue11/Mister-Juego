"""Busca fotos con licencia libre de los jugadores de jugadores.json (Commons, Wikipedias y Openverse).

Un fallo se apunta como error, nunca como «sin resultados», y se reintenta. Guarda en resultados.json
y lo sube a la rama cada 5 minutos, así que se puede relanzar y sigue donde estaba.
"""
import json, os, re, subprocess, time, html, unicodedata, urllib.request, urllib.parse, urllib.error

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "resultados.json")
UA = {"User-Agent": "LaLiguillaPhotoSearch/2.0 (https://github.com/Miwue11/Mister-Juego; non-commercial) python-urllib"}
INICIO = time.time()
TOPE = 330 * 60          # segundos; el trabajo de Actions se corta a las 6 h
SUBIDA = [time.time()]
ESPERA = [0]
FUTBOL = r"football|soccer|futbol|fútbol|futbal|fussball|fußball|futebol|calcio|voetbal|\bfc\b|\bcf\b|\bud\b|\brcd?\b|la ?liga|uefa|fifa|world cup|euro 20|olympi|u1[6-9]\b|u2[0-3]\b|sub-?(1|2)\d"


class Limite(Exception):
    pass


def n(s):
    s = s.replace("ı", "i").replace("ø", "o").replace("ł", "l").replace("đ", "d")
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub("[^a-z0-9]+", " ", s).split())


def limpio(s):
    return " ".join(html.unescape(re.sub("<[^>]+>", " ", s or "")).split())


def pedir(url, datos=None):
    """GET/POST que respeta Retry-After: ante un 429 se para todo lo que diga el servidor."""
    for k in range(5):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(url, data=datos, headers=UA), timeout=60))
            ESPERA[0] = 0
            return r
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                raise Limite(f"HTTP {e.code}")
            ESPERA[0] = min(max(30, ESPERA[0] * 2), 600)
            w = max(float(e.headers.get("retry-after") or 0), ESPERA[0])
            if w > 900:
                raise Limite(f"retry-after {w:.0f}")
            time.sleep(w)
        except (urllib.error.URLError, TimeoutError):
            time.sleep(5 * (k + 1))
    raise Limite("sin respuesta")


def api(host, **p):
    p["format"] = "json"
    for k in range(2):
        d = pedir(f"https://{host}/w/api.php", urllib.parse.urlencode(p).encode())
        time.sleep(1.5)
        if "error" not in d:
            return d
        time.sleep(10)
    raise Limite(d["error"].get("code"))


def ficha(f):
    i = (f.get("imageinfo") or [None])[0]
    if not i or i.get("mime") not in ("image/jpeg", "image/png"):
        return None
    e = i.get("extmetadata", {})
    g = lambda k: limpio(str(e.get(k, {}).get("value", "")))
    y = re.search(r"(19|20)\d\d", g("DateTimeOriginal"))
    return {"titulo": f["title"], "url": i["url"].split("?")[0], "pagina": i["descriptionurl"], "autor": g("Artist")[:150],
            "licencia": g("LicenseShortName"), "url_licencia": g("LicenseUrl"), "anio": int(y.group()) if y else None,
            "w": i["width"], "h": i["height"], "desc": g("ImageDescription")[:400], "cats": g("Categories")[:600],
            "restricciones": g("Restrictions")}


IMAGEINFO = dict(action="query", prop="imageinfo", iiprop="url|extmetadata|mime|size")


def corto(c):
    return " ".join(re.sub(r"\b(F\.?C\.?|C\.?F\.?|UD|RC|RCD|CD|SD|AD|national|football|soccer|team|men's|under-\d+)\b", "", c).split())


def equipos(j):
    return list(dict.fromkeys(e for e in map(corto, [j["club"]] + j["clubes"]) if e))


def largos(j):
    return [a for a in j["nombres"] if len(n(a).split()) >= 2]


def vale(f, j, via):
    """Descarta homónimos evidentes y ficheros que no nombran al jugador."""
    if j["nac"] and f["anio"] and f["anio"] - int(j["nac"][:4]) < 15:
        return False
    if via == "depicts":
        return True
    crudo = (f["titulo"] + " " + f["desc"] + " " + f["cats"]).lower()
    blob = n(crudo)
    contexto = re.search(FUTBOL, crudo) or any(re.search(rf"\b{re.escape(n(e))}\b", blob) for e in equipos(j) if n(e))
    nombres = largos(j) if via != "equipo" else [n(j["nombre"]).split()[-1]]
    return bool(contexto) and any(re.search(rf"\b{re.escape(n(a))}\b", blob) for a in nombres)


def anota(reg, f, via):
    if f and all(x["titulo"] != f["titulo"] for x in reg["c"]):
        reg["c"].append(dict(f, via=via))


def consultas(j):
    q = {}
    if j["q"]:
        q["depicts"] = "haswbstatement:P180=" + j["q"]
    if largos(j):
        q["nombre"] = " OR ".join(f'"{a}"' for a in largos(j)[:3])[:290]
    apellido = n(j["nombre"]).split()[-1]
    for e in equipos(j)[:4]:
        q["equipo " + e] = f'"{apellido}" "{e}"'
    return q


def fichas(titulos, j, reg, via):
    for k in range(0, len(titulos), 40):
        d = api("commons.wikimedia.org", titles="|".join(titulos[k:k + 40]), **IMAGEINFO)
        for p in d.get("query", {}).get("pages", {}).values():
            f = ficha(p)
            if f and vale(f, j, via):
                anota(reg, f, via)


def busca_commons(j, reg, via, q):
    """Búsqueda ligera (solo títulos) y después la ficha de cada fichero: el buscador se satura mucho menos."""
    titulos, extra = [], {}
    for _ in range(3):
        d = api("commons.wikimedia.org", action="query", list="search", srsearch=q, srnamespace=6, srlimit=50, srprop="", **extra)
        titulos += [r["title"] for r in d.get("query", {}).get("search", [])]
        extra = d.get("continue")
        if not extra:
            break
    vistos = {x["titulo"] for x in reg["c"]}
    fichas([t for t in titulos if t not in vistos and t.lower().endswith((".jpg", ".jpeg", ".png"))], j, reg, via.split()[0])


def busca_wikis(j, reg):
    """Todas las imágenes de sus artículos (no solo la principal) cuyo nombre de fichero lo cite."""
    apellidos = {n(a).split()[-1] for a in j["nombres"] if n(a)}
    titulos = set()
    for w, t in j["wikis"].items():
        d = api(w.replace("_", "-") + ".wikipedia.org", action="query", prop="images", imlimit=500, titles=t)
        for p in d.get("query", {}).get("pages", {}).values():
            for im in p.get("images", []):
                nombre = n(im["title"].split(":", 1)[-1])
                if any(a in nombre.split() for a in apellidos):
                    titulos.add("File:" + im["title"].split(":", 1)[-1])
    fichas(sorted(titulos), j, reg, "articulo")


def busca_openverse(j, reg):
    q = urllib.parse.urlencode({"q": f'"{j["nombre"]}"', "license": "cc0,pdm,by,by-sa", "page_size": 20})
    d = pedir("https://api.openverse.org/v1/images/?" + q)
    reg["openverse"] = [{k: x.get(k) for k in ("title", "url", "foreign_landing_url", "creator", "license", "license_version", "license_url", "source")}
                        for x in d.get("results", []) if n(j["nombre"]) in n((x.get("title") or "") + " " + " ".join(t["name"] for t in x.get("tags") or []))]


def guardar(res, subir=False):
    json.dump(res, open(SALIDA, "w"), ensure_ascii=False, indent=1)
    if os.environ.get("GITHUB_ACTIONS") and (subir or time.time() - SUBIDA[0] > 300):
        SUBIDA[0] = time.time()
        for orden in (["git", "add", SALIDA], ["git", "commit", "-qm", "Resultados de la búsqueda de fotos"],
                      ["git", "pull", "-q", "--rebase"], ["git", "push", "-q"]):
            subprocess.run(orden, cwd=AQUI)


def main():
    jugadores = json.load(open(os.path.join(AQUI, "jugadores.json")))
    res = json.load(open(SALIDA)) if os.path.exists(SALIDA) else {}
    openverse = True
    for vuelta in range(6):
        fallos = 0
        for i, j in enumerate(jugadores):
            if time.time() - INICIO > TOPE:
                break
            reg = res.setdefault(str(j["k"]), {"c": [], "q": {}})
            tareas = [(via, lambda via=via, q=q: busca_commons(j, reg, via, q)) for via, q in consultas(j).items()]
            tareas.append(("articulos", lambda: busca_wikis(j, reg)))
            if openverse:
                tareas.append(("openverse", lambda: busca_openverse(j, reg)))
            for via, fn in tareas:
                if reg["q"].get(via) == "ok":
                    continue
                try:
                    fn()
                    reg["q"][via] = "ok"
                except Exception as e:
                    reg["q"][via] = "error: " + str(e)[:60]
                    if via == "openverse":
                        openverse = False      # cupo anónimo agotado: no insistir
                    else:
                        fallos += 1
            guardar(res)
            if i % 10 == 0:
                print(f"vuelta {vuelta} jugador {i}/{len(jugadores)} fallos {fallos} con candidata {sum(1 for r in res.values() if r['c'])}", flush=True)
        if not fallos or time.time() - INICIO > TOPE:
            break
        time.sleep(300)
    incompletos = sum(1 for r in res.values() if any(v != "ok" for k, v in r["q"].items() if k != "openverse"))
    print(f"FIN revisados {len(res)}/{len(jugadores)} incompletos {incompletos}")
    guardar(res, subir=True)


if __name__ == "__main__":
    main()
