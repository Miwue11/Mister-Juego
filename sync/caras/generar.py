# Genera las caras que faltan: baja la foto, la mide, dibuja los tres estados y los guarda en WebP.
# Uso: python generar.py <lista.json> <carpeta de modelos>   (lista: [{ id, url, mister, eq, pos }])
import hashlib
import json
import pathlib
import sys
import tempfile
import urllib.request

import numpy as np

from comic import dibujar
from encuadre import encuadrar
from foto import crear_modelos, preparar
from gestos import gesto

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
SALIDA = RAIZ / "public" / "caras"
INDICE = RAIZ / "src" / "lib" / "caras" / "indice.json"
EXCLUIDAS = AQUI / "excluidas.json"  # ids sin dibujo (se ve la foto)
SOLO_MISTER = AQUI / "solo-mister.json"  # ids cuya foto de FutbolFantasy sale mal: se dibujan con la de Mister
FUENTES = ("https://media.futbolfantasy.com/", "https://cdn-mister.mundodeportivo.com/")
ESTADOS = ("forma", "normal", "mala")
ESTILO = "comic-2"  # al cambiar el estilo, subirlo redibuja todas
# Color de la camiseta por equipo (id de Mister); los porteros van de oscuro.
CAMISETA = {1: "#ee2523", 2: "#cb3524", 3: "#a50044", 4: "#0bb363", 5: "#8ac3ee", 6: "#1a5fb4", 8: "#007fc8",
            9: "#005999", 12: "#7a1f3d", 13: "#55a7e0", 14: "#f4f4f4", 15: "#f4f4f4", 16: "#1560bd", 17: "#f4f4f4",
            19: "#f4f4f4", 20: "#ffe667", 23: "#f4f4f4", 48: "#0761af", 50: "#b4053f", 1490: "#f4f4f4"}
PORTERO = "#22262b"


def huella(url):
    """Cambia si cambia la foto: sirve para redibujar y para que el móvil no enseñe la vieja."""
    return hashlib.sha1(f"{ESTILO} {url}".encode()).hexdigest()[:8]


def leer_json(ruta, defecto):
    return json.loads(ruta.read_text()) if ruta.exists() else defecto


def fotos(jugador, solo_mister):
    """Las fotos del jugador por orden de preferencia: FutbolFantasy y, de reserva, Mister."""
    primera = None if jugador["id"] in solo_mister else jugador.get("url")
    return [u for u in (primera, jugador.get("mister")) if u]


def pendientes(lista, indice, excluidas, solo_mister):
    return [j for j in lista if j["id"] not in excluidas
            and indice.get(j["id"]) not in [huella(u) for u in fotos(j, solo_mister)]]


def bajar(url, destino):
    """Baja la foto, en grande si se puede (solo de los dos sitios de fotos conocidos)."""
    if not url.startswith(FUENTES):
        return False
    url = url.replace("/thumb/150x150/", "/thumb/1000x1000/")
    try:
        pet = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        destino.write_bytes(urllib.request.urlopen(pet, timeout=30).read())
        return True
    except OSError:
        return False


def preparar_primera(jugador, modelos, foto, solo_mister):
    """La cabeza preparada y la foto usada: la primera fuente en la que se ve la cara."""
    for url in fotos(jugador, solo_mister):
        lista = preparar(modelos, str(foto)) if bajar(url, foto) else None
        if lista:
            return lista, url
    return None, None


def guardar_caras(jugador, cabeza):
    """Dibuja los tres estados y los guarda."""
    img, figura, P, partes = cabeza
    ropa = PORTERO if jugador.get("pos") == 1 else CAMISETA.get(jugador.get("eq"), "#444444")
    base, info = dibujar(img, figura, P, partes, np.float32([int(ropa[i:i + 2], 16) for i in (1, 3, 5)]))
    for e in ESTADOS:
        cara = gesto(base, P, info, e, int(jugador["id"]))
        encuadrar(cara, P).save(SALIDA / f"{jugador['id']}-{e}.webp", quality=80, method=4)


def dibujar_todas(lista, modelos, tmp, solo_mister):
    """{id: huella de la foto usada} de los que han quedado dibujados."""
    hechas = {}
    for j in lista:
        cabeza, url = preparar_primera(j, modelos, tmp / f"{int(j['id'])}.png", solo_mister)
        if cabeza:
            guardar_caras(j, cabeza)
            hechas[j["id"]] = huella(url)
    return hechas


def borrar_caras(ident):
    for e in ESTADOS:
        (SALIDA / f"{ident}-{e}.webp").unlink(missing_ok=True)


def guardar_indice(indice):
    INDICE.parent.mkdir(parents=True, exist_ok=True)
    INDICE.write_text(json.dumps(dict(sorted(indice.items())), separators=(",", ":")) + "\n")


def main(ruta_lista, carpeta_modelos):
    lista = [j for j in json.loads(pathlib.Path(ruta_lista).read_text()) if str(j["id"]).isdigit()]
    excluidas = set(leer_json(EXCLUIDAS, []))
    solo_mister = set(leer_json(SOLO_MISTER, []))
    indice = {k: v for k, v in leer_json(INDICE, {}).items() if k not in excluidas}
    for ident in excluidas:
        borrar_caras(ident)
    SALIDA.mkdir(parents=True, exist_ok=True)
    faltan = pendientes(lista, indice, excluidas, solo_mister)
    with tempfile.TemporaryDirectory() as carpeta:
        hechas = dibujar_todas(faltan, crear_modelos(carpeta_modelos), pathlib.Path(carpeta), solo_mister) if faltan else {}
    indice.update(hechas)
    guardar_indice(indice)
    # solo cifras: los registros de Actions son públicos
    print(f"caras: {len(hechas)} nuevas, {len(faltan) - len(hechas)} sin cara, {len(indice)} en total")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
