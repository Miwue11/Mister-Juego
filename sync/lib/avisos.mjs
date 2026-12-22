// Avisos al móvil de La Liguilla. Cada móvil guarda su token en usuarios/{uid}.tokens al activarlos
// en la app; cada miembro de una liga tiene sus uids (sus móviles) en ligas/{código}.miembros.
// usuarios/{uid}.ligasSinAvisos: ligas que ese móvil ha silenciado.
import { getMessaging } from "firebase-admin/messaging";
import { FieldValue } from "firebase-admin/firestore";
import { ligaSilenciada } from "../../shared/reglas.js";

const URL_JUEGO = "https://miwue11.github.io/Mister-Juego/";

// Tokens que el servidor de avisos da por muertos (app desinstalada, permiso quitado…).
function tokensMuertos(res, tokens) {
  return res.responses.map((r, i) => (!r.success && /not-registered|invalid-registration|invalid-argument/.test(r.error?.code || "") ? tokens[i] : null)).filter(Boolean);
}

// Manda el aviso a un móvil, salvo que no tenga avisos o haya silenciado la liga; borra sus tokens muertos.
async function avisarMovil(db, uid, codigo, data) {
  const ref = db.doc("usuarios/" + uid);
  const snap = await ref.get();
  const usuario = snap.exists ? snap.data() : {};
  const tokens = usuario.tokens || [];
  if (!tokens.length || ligaSilenciada(usuario.ligasSinAvisos, codigo)) return null;
  const res = await getMessaging().sendEachForMulticast({ tokens, data, webpush: { headers: { Urgency: "high", TTL: "86400" } } });
  const dead = tokensMuertos(res, tokens);
  if (dead.length) await ref.update({ tokens: FieldValue.arrayRemove(...dead) });
  return `${res.successCount}/${tokens.length}`;
}

// Manda un aviso a los móviles de esos miembros de la liga.
export async function notify(db, miembros, liga, codigo, { title, body, tag, tab }) {
  const data = { title, body, tag: tag || "", url: `${URL_JUEGO}?liga=${codigo}${tab ? `&tab=${tab}` : ""}` };
  for (const m of new Set(miembros)) {
    for (const uid of liga?.miembros?.[m]?.uids || []) {
      try {
        const r = await avisarMovil(db, uid, codigo, data);
        if (r) console.log(`Aviso a un miembro: ${r}`);
      } catch (e) { console.warn(`Aviso a un miembro: ${e.message}`); }
    }
  }
}

// Envía los eventos pendientes de la liga (los escriben la app y el árbitro en juegoEventos).
export async function avisarEventos(db, liga, codigo) {
  const miembros = Object.keys(liga?.miembros || {});
  const pend = (await db.collection("juegoEventos").where("avisado", "==", false).limit(100).get()).docs;
  for (const d of pend) {
    const e = d.data();
    const para = e.para || miembros.filter(m => m !== e.autor);
    if (Date.now() - (e.ts || 0) < 2 * 864e5 && para.length && e.titulo) {
      await notify(db.raiz || db, para, liga, codigo, { title: e.titulo, body: e.texto, tag: d.id, tab: /^[a-z]{1,12}$/.test(e.tab || "") ? e.tab : "muro" });
    }
    await d.ref.update({ avisado: true });
  }
}
