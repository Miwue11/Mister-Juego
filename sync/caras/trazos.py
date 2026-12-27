# Pinceles del cómic: manchas, curvas y líneas de grosor variable sobre la imagen de trabajo.
import cv2
import numpy as np

from foto import LADO

TINTA = np.float32([34, 20, 18])


def capa_poli(puntos):
    """Máscara (0 a 1) de un polígono con bordes suaves."""
    m = np.zeros((LADO, LADO), np.uint8)
    cv2.fillPoly(m, [(np.float32(puntos) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
    return m.astype(np.float32) / 255


def pinta(lienzo, mascara, color):
    """Mezcla un color sobre el lienzo según la máscara."""
    k = mascara[..., None]
    lienzo[:] = lienzo * (1 - k) + np.float32(color) * k


def bezier(a, b, c, n=24):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c


def trazo(lienzo, curva, g0, g1, color, fuerza=1.0, afila=True):
    """Pincelada que va de un grosor a otro; con `afila` termina en punta."""
    d = np.gradient(curva, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6
    normal = np.stack([-d[:, 1], d[:, 0]], 1)
    t = np.linspace(0, 1, len(curva))
    ancho = g0 + (g1 - g0) * t
    if afila:
        ancho = ancho * np.clip(np.sin(np.pi * (t * .94 + .03)) * 1.3, 0, 1)
    lados = np.vstack([curva + normal * ancho[:, None] / 2, (curva - normal * ancho[:, None] / 2)[::-1]])
    pinta(lienzo, capa_poli(lados) * fuerza, color)
