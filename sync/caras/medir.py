# Mide la cara de una foto de jugador (en local, con MediaPipe) y devuelve las formas y colores para dibujarla.
import colorsys

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as tareas
from mediapipe.tasks.python import vision

LADO = 900  # lado de la imagen ampliada sobre la que se mide
CONTORNO = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
            150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
LABIOS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
BOCA_DENTRO = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
OJOS = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7],
        [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249]]
CEJAS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]]
IRIS = [[469, 470, 471, 472], [474, 475, 476, 477]]
BARBA = [93, 137, 205, 203, 2, 423, 425, 366, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
         150, 136, 172, 58, 132]
MEJILLAS = [[117, 118, 101, 36, 205, 187, 123], [346, 347, 330, 266, 425, 411, 352]]
# clases del segmentador
PELO, PIEL_CUERPO, PIEL_CARA, ROPA = 1, 2, 3, 4


def crear_modelos(carpeta):
    """Carga el detector de puntos de la cara y el separador de pelo, piel y ropa."""
    puntos = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=tareas.BaseOptions(model_asset_path=f"{carpeta}/face_landmarker.task")))
    partes = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
        base_options=tareas.BaseOptions(model_asset_path=f"{carpeta}/selfie_multiclass_256x256.tflite"),
        output_category_mask=False, output_confidence_masks=True))
    return puntos, partes


def _imagen_mp(rgb):
    return mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))


def _leer(ruta):
    """Foto sobre fondo blanco y la máscara de lo que no es transparente."""
    crudo = cv2.imread(ruta, cv2.IMREAD_UNCHANGED)
    if crudo is None:
        return None
    if crudo.ndim == 2:
        crudo = cv2.cvtColor(crudo, cv2.COLOR_GRAY2BGR)
    alfa = crudo[:, :, 3:4] / 255. if crudo.shape[2] == 4 else np.ones(crudo.shape[:2] + (1,))
    bgr = crudo[:, :, :3] * alfa + 255 * (1 - alfa)
    return cv2.cvtColor(bgr.astype(np.uint8), cv2.COLOR_BGR2RGB), (alfa[:, :, 0] > .5).astype(np.uint8)


def _recortar_cabeza(rgb, figura, cara, escala_ancho=2.3):
    """Recorta alrededor de la cabeza y amplía; devuelve también la figura con el mismo recorte."""
    h, w = rgb.shape[:2]
    xs = [p.x * w for p in cara]
    ys = [p.y * h for p in cara]
    lado = (max(xs) - min(xs)) * escala_ancho
    x0, y0, s = int((max(xs) + min(xs)) / 2 - lado / 2), int(min(ys) - lado * .3), int(lado)

    def cortar(im, fondo, modo):
        con_borde = cv2.copyMakeBorder(im, s, s, s, s, cv2.BORDER_CONSTANT, value=fondo)
        return cv2.resize(con_borde[y0 + s:y0 + 2 * s, x0 + s:x0 + 2 * s], (LADO, LADO), interpolation=modo)

    return cortar(rgb, (255, 255, 255), cv2.INTER_LANCZOS4), cortar(figura, 0, cv2.INTER_LINEAR).astype(bool)


def _clases(partes, img):
    res = partes.segment(_imagen_mp(img))
    conf = [cv2.resize(np.squeeze(m.numpy_view()), (LADO, LADO), interpolation=cv2.INTER_CUBIC) for m in res.confidence_masks]
    return np.stack(conf).argmax(0)


def curva(puntos, cerrada=True, t=1 / 6):
    """Trazado SVG suave que pasa por los puntos."""
    p = np.asarray(puntos, float)
    n = len(p)
    d = f"M{p[0, 0]:.1f} {p[0, 1]:.1f}"
    for i in range(n if cerrada else n - 1):
        a = p[(i - 1) % n] if cerrada or i else p[0]
        b, c = p[i], p[(i + 1) % n]
        e = p[(i + 2) % n] if cerrada or i + 2 < n else p[-1]
        c1, c2 = b + (c - a) * t, c - (e - b) * t
        d += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {c[0]:.1f} {c[1]:.1f}"
    return d + ("Z" if cerrada else "")


def manchas(mascara, minimo, eps=2.5, suave=9):
    """Convierte una máscara en trazados suaves, sin las manchas pequeñas."""
    m = (cv2.GaussianBlur(mascara.astype(np.float32), (0, 0), suave / 3) > .5).astype(np.uint8)
    contornos, familia = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = ""
    for i, c in enumerate(contornos):
        hueco = familia[0][i][3] >= 0
        if cv2.contourArea(c) < (max(minimo, 3000) if hueco else minimo):
            continue
        a = cv2.approxPolyDP(c, eps, True)[:, 0, :]
        if len(a) > 2:
            out += curva(a, t=.13)
    return out


def color(img, mascara, q=50, sat=1.0):
    """Color representativo (percentil q) de una zona, con la saturación ajustada."""
    px = img[mascara]
    c = np.percentile(px, q, axis=0) if len(px) else np.array([120, 90, 70])
    g = c.mean()
    return np.clip(g + (c - g) * sat, 0, 255)


def _hex(c):
    return "#%02x%02x%02x" % tuple(int(v) for v in c)


def _poligono(P, idx):
    return cv2.fillPoly(np.zeros((LADO, LADO), np.uint8), [P[idx].astype(np.int32)], 1).astype(bool)


def _dilatar(m, n):
    return cv2.dilate(m.astype(np.uint8), np.ones((n, n), np.uint8)).astype(bool)


def _referencia_por_lado(img, pelo, P, fw, lref):
    """Con luz de lado, la mejilla en sombra no es barba: cada lado se compara con su propia piel."""
    lados = sorted(MEJILLAS, key=lambda m: P[m, 0].mean())
    izq, der = (min(lref, float(color(img, _poligono(P, m) & ~pelo, 66, 1.12) @ [.299, .587, .114]) * 1.045)
                for m in lados)
    paso = np.clip((np.arange(LADO) - P[1, 0]) / (fw * .2) + .5, 0, 1)
    return np.ones((LADO, 1)) * (izq + (der - izq) * paso)


def _zonas(img, figura, cls, P):
    """Máscaras de cada parte de la cara, y el color de piel de referencia."""
    yy = np.arange(LADO)[:, None] * np.ones((1, LADO))
    fw = float(np.linalg.norm(P[454] - P[234]))
    ovalo, labios = _poligono(P, CONTORNO), _poligono(P, LABIOS)
    ojos = _poligono(P, OJOS[0]) | _poligono(P, OJOS[1])
    cejas = _poligono(P, CEJAS[0]) | _poligono(P, CEJAS[1])
    pelo = cls == PELO
    # pelo que el separador no ve (mechas claras): dentro del recorte de la foto y fuera de la cara
    frente = min(P[105, 1], P[334, 1])
    pelo |= figura & (yy < frente) & ~ovalo & (cls != PIEL_CARA) & (cls != PIEL_CUERPO)
    pelo |= figura & (yy < P[10, 1]) & (cls != PIEL_CARA)
    piel = (cls == PIEL_CUERPO) | (cls == PIEL_CARA) | (ovalo & ~pelo)
    lum = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_RGB2GRAY), (0, 0), 1.5).astype(float)
    loc = cv2.GaussianBlur(lum, (0, 0), 3)
    mejillas = _poligono(P, MEJILLAS[0]) | _poligono(P, MEJILLAS[1])
    ref = np.clip(color(img, mejillas & ~pelo, 66, 1.12) * 1.045, 0, 255)
    lref = float(ref @ [.299, .587, .114])
    zona_barba = _dilatar(_poligono(P, BARBA), 15) & ~_dilatar(labios, 7) & (cls != ROPA)
    interior = cv2.erode(ovalo.astype(np.uint8), np.ones((int(fw * .13) | 1,) * 2, np.uint8)).astype(bool)
    zona_barba |= ovalo & (yy > P[[33, 263], 1].mean()) & ~interior
    local = _referencia_por_lado(img, pelo, P, fw, lref)
    barba = zona_barba & (loc < local * .70)
    sombra_barba = zona_barba & (loc < local * .86) & ~barba
    libre = ovalo & ~pelo & ~_dilatar(ojos, 9) & ~_dilatar(cejas, 9) & ~_dilatar(labios, 5) & ~barba
    return dict(yy=yy, fw=fw, ovalo=ovalo, labios=labios, ojos=ojos, pelo=pelo, piel=piel, lum=lum, loc=loc,
                lref=lref, barba=barba, sombra_barba=sombra_barba, libre=libre)


def _tono_natural(c):
    """Las fotos con luz fría dejan la piel gris o morada: se lleva al margen de tonos de piel."""
    h, s, v = colorsys.rgb_to_hsv(*(c / 255))
    if h > .5:  # rojos azulados
        h = 0
    h, s = min(max(h, .042), .075), min(max(s, .38), .62)
    return np.array(colorsys.hsv_to_rgb(h, s, v)) * 255


def _tono_piel(img, cls, P, z):
    """Color de la piel: el tono medio-claro de la cara sin barba, pelo ni rasgos."""
    zona = z["libre"] & ~z["sombra_barba"] & (cls == PIEL_CARA) & (z["yy"] < P[13, 1])
    if zona.sum() < 500:
        zona = z["libre"]
    lum = z["lum"]
    banda = zona & (lum >= np.percentile(lum[zona], 50)) & (lum <= np.percentile(lum[zona], 72))
    return _tono_natural(np.clip(color(img, banda, 50, 1.08) * 1.11, 0, 255))


def _colores_piel(img, cls, P, z):
    piel = _tono_piel(img, cls, P, z)
    oscura = piel * .84
    return dict(piel=_hex(piel), sombra=_hex(oscura * .85 + oscura.mean() * .15),
                luz=_hex(np.clip(piel * 1.09 + 4, 0, 255)), linea=_hex(piel * .28))


def _formas_piel(P, z):
    bl = cv2.GaussianBlur(z["lum"], (0, 0), 5)
    media = np.median(bl[z["libre"]])
    return dict(skin=manchas(z["piel"] & (z["yy"] < P[152, 1] + z["fw"] * .5), 3000, 2),
                cara=curva(P[CONTORNO]),
                f_sombra=manchas(z["libre"] & (bl < media * .80), 250, 3, 13),
                f_luz=manchas(z["libre"] & (bl > media * 1.16), 350, 3, 15))


def _raices(P, z):
    """Puntos de la línea del pelo (para las greñas) y de lo alto de la cabeza (pelos sueltos)."""
    pelo, fw = z["pelo"], z["fw"]
    raiz, alto = [], []
    for dx in np.linspace(-.3, .3, 11):
        x = int(P[10, 0] + dx * fw)
        col = np.where(pelo[:int(P[105, 1] - fw * .05), x])[0]
        raiz.append([x, float(col.max()) if len(col) else float(P[10, 1])])
    for dx in (-.34, -.2, -.05, .11, .27, .36):
        x = int(P[10, 0] + dx * fw)
        col = np.where(pelo[:int(P[10, 1] + fw * .1), x])[0]
        if len(col):
            alto.append([x, float(col.min())])
    return dict(raiz=raiz, alto=alto)


def _formas_pelo(img, z):
    pelo, loc = z["pelo"], z["loc"]
    tono = color(img, pelo, 45, 1.05)
    if tono.mean() > 100:  # pelo claro: se toma un tono más luminoso
        tono = np.clip(color(img, pelo, 70, 1.05) * 1.06, 0, 255)
    hay = pelo.sum() > 500
    oscuro = pelo & (loc < np.percentile(loc[pelo], 30)) if hay else pelo
    claro = pelo & (loc > np.percentile(loc[pelo], 78)) if hay else pelo
    barba = color(img, z["barba"], 50) if z["barba"].sum() > 200 else tono * .6
    return dict(pelo=manchas(pelo, 600, 2.2, 7), pc=_hex(tono), pelo_o=manchas(oscuro, 250, 2.5, 7),
                pelo_c=manchas(claro, 200, 2.5, 7), po=_hex(tono * .68), pl=_hex(np.clip(tono * 1.28 + 8, 0, 255)),
                barba=manchas(z["barba"], 120, 2, 7), bs=manchas(z["sombra_barba"], 200, 3, 11), bc=_hex(barba))


def _formas_rasgos(img, P, z):
    cejas = _poligono(P, CEJAS[0]) | _poligono(P, CEJAS[1])
    oscuro = (z["loc"] < z["lref"] * .74) & ~z["pelo"] & ~_dilatar(z["ojos"], 5)
    return dict(iris=_hex(color(img, _poligono(P, IRIS[0]) | _poligono(P, IRIS[1]), 40, 1.2)),
                labio=_hex(color(img, z["labios"] & ~_poligono(P, BOCA_DENTRO), 55, 1.1)),
                ceja=_hex(color(img, cejas, 22)),
                cejas_m=[manchas(_dilatar(_poligono(P, b), 13) & oscuro, 150, 1.5, 5) for b in CEJAS])


def _de_frente(P, giro):
    """¿La cara mira más o menos de frente? (si no, el dibujo sale torcido)."""
    izq, der = np.linalg.norm(P[1] - P[234]), np.linalg.norm(P[454] - P[1])
    return 1 / giro < izq / max(der, 1) < giro


def medir(modelos, ruta, giro=1.66):
    """Medidas de la foto, o None si no hay una sola cara clara y de frente."""
    puntos, partes = modelos
    leida = _leer(ruta)
    if leida is None:
        return None
    rgb, figura = leida
    caras = puntos.detect(_imagen_mp(rgb)).face_landmarks
    if len(caras) != 1:
        return None
    img, figura = _recortar_cabeza(rgb, figura, caras[0])
    caras = puntos.detect(_imagen_mp(img)).face_landmarks
    if not caras:
        return None
    P = np.array([(p.x * LADO, p.y * LADO) for p in caras[0]])
    if not _de_frente(P, giro):
        return None
    cls = _clases(partes, img)
    z = _zonas(img, figura, cls, P)
    if z["libre"].sum() < 2000:
        return None
    ys = np.where((z["pelo"] | z["piel"]).any(1))[0]
    arriba = max(ys.min() - z["fw"] * .07, -60)
    return dict(P=P.round(1).tolist(), fw=z["fw"], arriba=float(min(arriba, P[10, 1] - z["fw"] * .35)),
                ropa=manchas(cls == ROPA, 2000, 3), **_colores_piel(img, cls, P, z), **_formas_piel(P, z),
                **_raices(P, z), **_formas_pelo(img, z), **_formas_rasgos(img, P, z))
