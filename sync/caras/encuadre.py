# Recorta el dibujo a un cuadrado centrado en la cara y lo deja a su tamaño final.
import numpy as np
from PIL import Image

from foto import LADO


def encuadrar(dibujo, P, lado=320):
    ys = np.where(dibujo[..., 3] > 128)[0]
    fw = np.linalg.norm(P[454] - P[234])
    abajo = min(P[152][1] + fw * .28, LADO)
    arriba = max(ys.min() - fw * .06, 0)
    t = max(abajo - arriba, fw * 1.45)
    cx = (P[234][0] + P[454][0]) / 2
    im = Image.fromarray(dibujo, 'RGBA').crop((int(cx - t / 2), int(abajo - t), int(cx + t / 2), int(abajo)))
    return im.resize((lado, lado), Image.LANCZOS)
