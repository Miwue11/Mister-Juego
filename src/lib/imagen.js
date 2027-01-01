// Fotos de perfil: se recortan en cuadrado por el centro y se reducen a JPEG pequeño en el propio móvil,
// para guardarlas en la base de datos sin servicio de archivos aparte.

export const LADO_FOTO = 160;      // píxeles del lado de la foto guardada
export const MAX_FOTO = 60000;     // tamaño máximo del texto data:… (las reglas de la base de datos lo exigen)

// Carga un archivo de imagen en un <img>.
function cargar(file) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

// Archivo de imagen → data:image/jpeg;base64,… cuadrado de LADO_FOTO px y menor que MAX_FOTO.
export async function fotoDePerfil(file) {
  if (!file?.type?.startsWith("image/")) throw new Error("Elige una imagen");
  const img = await cargar(file);
  const lado = Math.min(img.naturalWidth, img.naturalHeight);
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = LADO_FOTO;
  const pincel = lienzo.getContext("2d");
  pincel.fillStyle = "#fff";   // el JPEG no guarda transparencia: sin fondo, un escudo en PNG salía sobre negro
  pincel.fillRect(0, 0, LADO_FOTO, LADO_FOTO);
  pincel.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
  for (const calidad of [0.85, 0.7, 0.5]) {
    const datos = lienzo.toDataURL("image/jpeg", calidad);
    if (datos.length < MAX_FOTO) return datos;
  }
  throw new Error("La imagen es demasiado pesada");
}
