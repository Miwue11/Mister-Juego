# Lee una foto de jugador y recorta la cabeza, con sus puntos de la cara y sus partes (pelo, piel, ropa...).
import cv2
import mediapipe as mp
import numpy as np
import onnxruntime
from mediapipe.tasks import python as tareas
from mediapipe.tasks.python import vision

LADO = 900  # lado de la imagen de trabajo
# clases del separador de partes (BiSeNet, CelebAMask)
PIEL, CEJAS, OJOS, OREJAS, BOCA, LABIOS, CUELLO, COLLAR, ROPA, PELO = 1, (2, 3), (4, 5), (7, 8), 11, (12, 13), 14, 15, 16, 17


def crear_modelos(carpeta):
    """Carga el detector de puntos de la cara y el separador de partes."""
    puntos = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=tareas.BaseOptions(model_asset_path=f"{carpeta}/face_landmarker.task")))
    partes = onnxruntime.InferenceSession(f"{carpeta}/bisenet34.onnx", providers=["CPUExecutionProvider"])
    return puntos, partes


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


def _caras(puntos, rgb):
    imagen = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
    return puntos.detect(imagen).face_landmarks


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


def _separar(partes, img):
    """Qué parte es cada píxel."""
    x = cv2.resize(img, (512, 512), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    x = ((x - [.485, .456, .406]) / [.229, .224, .225]).astype(np.float32).transpose(2, 0, 1)[None]
    salida = partes.run(None, {partes.get_inputs()[0].name: x})[0][0]
    return np.stack([cv2.resize(c, (LADO, LADO)) for c in salida]).argmax(0).astype(np.uint8)


def _calentar(img, partes):
    """Quita el tono morado que deja la luz fría: solo en la piel y solo si tiene más azul que verde."""
    piel = np.isin(partes, [PIEL, *OREJAS, 10, *LABIOS, CUELLO])
    if piel.sum() < 400:
        return img
    _, verde, azul = np.median(img[piel], 0)
    if azul < verde * .95:
        return img
    peso = cv2.GaussianBlur(piel.astype(np.float32), (0, 0), 3)
    salida = img.copy()
    salida[:, :, 2] = (img[:, :, 2] * (1 - peso * (1 - verde * .82 / max(azul, 1)))).clip(0, 255).astype(np.uint8)
    return salida


def preparar(modelos, ruta):
    """(cabeza, figura, puntos, partes) de la foto, o None si no se ve una cara."""
    puntos, partes = modelos
    leida = _leer(ruta)
    if leida is None:
        return None
    rgb, figura = leida
    caras = _caras(puntos, rgb)
    if not caras:
        return None
    img, figura = _recortar_cabeza(rgb, figura, caras[0])
    caras = _caras(puntos, img)
    if not caras:
        return None
    P = np.array([(p.x * LADO, p.y * LADO) for p in caras[0]])
    separadas = _separar(partes, img)
    return _calentar(img, separadas), figura, P, separadas
