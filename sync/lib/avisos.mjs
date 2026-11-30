// Avisos al móvil: se usan los mismos móviles que activaron avisos en la app de cláusulas (avisos/{miembro}).
// Cada aviso abre el juego en la pestaña indicada.
import { getMessaging } from "firebase-admin/messaging";
import { FieldValue } from "firebase-admin/firestore";
import { MIEMBROS } from "../../shared/reglas.js";

const URL_JUEGO = "https://miwue11.github.io/Mister-Juego/";

// Un miembro del juego recibe avisos si se llama como alguien de la app de cláusulas (sin tildes ni mayúsculas).
const sinTilde = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const deClausulas = nombre => MIEMBROS.find(m => sinTilde(m) === sinTilde(nombre)) || null;

export async function notify(db, members, { title, body, tag, tab }) {
  for (const m of [...new Set(members.map(deClausulas))].filter(Boolean)) {
    try {
      const ref = db.doc("avisos/" + m);
      const snap = await ref.get();
      const tokens = snap.exists ? snap.data().tokens || [] : [];
      if (!tokens.length) continue;
      const res = await getMessaging().sendEachForMulticast({
        tokens,
        data: { title, body, tag: tag || "", tab: "", url: URL_JUEGO + (tab ? `?tab=${tab}` : "") },
        webpush: { headers: { Urgency: "high", TTL: "86400" } }
      });
      const dead = res.responses.map((r, i) => (!r.success && /not-registered|invalid-registration|invalid-argument/.test(r.error?.code || "") ? tokens[i] : null)).filter(Boolean);
      if (dead.length) await ref.update({ tokens: FieldValue.arrayRemove(...dead) });
      console.log(`Aviso a ${m}: ${res.successCount}/${tokens.length}`);
    } catch (e) { console.warn(`Aviso a ${m}: ${e.message}`); }
  }
}

// Envía los eventos pendientes (los escriben la app y el árbitro en juegoEventos).
export async function avisarEventos(db, miembros = []) {
  const pend = (await db.collection("juegoEventos").where("avisado", "==", false).limit(100).get()).docs;
  for (const d of pend) {
    const e = d.data();
    const para = e.para || miembros.filter(m => m !== e.autor);
    if (Date.now() - (e.ts || 0) < 2 * 864e5 && para.length && e.titulo) await notify(db, para, { title: e.titulo, body: e.texto, tag: d.id, tab: e.tab || "muro" });
    await d.ref.update({ avisado: true });
  }
}
