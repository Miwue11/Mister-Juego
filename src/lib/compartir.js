// Compartir una imagen: con la hoja de compartir del móvil si se puede (WhatsApp, Telegram…) y, si no,
// descargándola. Devuelve "compartida", "descargada" o "cancelada".
export async function compartirImagen(blob, nombre, texto) {
  const archivo = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], text: texto }); return "compartida"; }
    catch (e) { if (e?.name === "AbortError") return "cancelada"; }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "descargada";
}
