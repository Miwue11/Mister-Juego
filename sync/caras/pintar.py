# Convierte los SVG de las caras en WebP. Va en un proceso aparte: junto a MediaPipe se atasca.
# Uso: python pintar.py <carpeta con los SVG> <carpeta de salida> <id>...
import io
import pathlib
import sys

import resvg_py
from PIL import Image

ESTADOS = ("forma", "normal", "mala")


def pintar(svg, destino):
    png = resvg_py.svg_to_bytes(svg_string=svg.read_text(), skip_system_fonts=True)
    Image.open(io.BytesIO(bytes(png))).save(destino, quality=82, method=4)


if __name__ == "__main__":
    origen, salida, *ids = sys.argv[1:]
    for ident in ids:
        for e in ESTADOS:
            pintar(pathlib.Path(origen) / f"{ident}-{e}.svg", pathlib.Path(salida) / f"{ident}-{e}.webp")
