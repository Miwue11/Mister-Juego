// Avisos al móvil de La Liguilla. Cada móvil guarda su token en usuarios/{uid}.tokens al activarlos
// en la app; cada miembro de una liga tiene sus uids (sus móviles) en ligas/{código}.miembros.
// usuarios/{uid}.ligasSinAvisos: ligas que ese móvil ha silenciado.
import { getMessaging } from "firebase-admin/messaging";
import { FieldValue } from "firebase-admin/firestore";

const URL_JUEGO = "https://miwue11.github.io/Mister-Juego/";

// ¿Este móvil ha quitado los avisos de esta liga?
export function silenciada(usuario, codigo) {
  return (usuario?.ligasSinAvisos || []).includes(codigo);
}

// Manda un aviso a los móviles de esos miembros de la liga.
export async function notify(db, miembros, liga, codigo, { title, body, tag, tab }) {
  for (const m of [...new Set(miembros)]) {
    const uids = liga?.miembros?.[m]?.uids || [];
    for (const uid of uids) {
      try {
        const ref = db.doc("usuarios/" + uid);
        const snap = await ref.get();
        const tokens = snap.exists ? snap.data().tokens || [] : [];
        if (!tokens.length || silenciada(snap.data(), codigo)) continue;
        const res = await getMessaging().sendEachForMulticast({
          tokens,
          data: { title, body, tag: tag || "", url: `${URL_JUEGO}?liga=${codigo}${tab ? `&tab=${tab}` : ""}` },
          webpush: { headers: { Urgency: "high", TTL: "86400" } }
        });
        const dead = res.responses.map((r, i) => (!r.success && /not-registered|invalid-registration|invalid-argument/.test(r.error?.code || "") ? tokens[i] : null)).filter(Boolean);
        if (dead.length) await ref.update({ tokens: FieldValue.arrayRemove(...dead) });
        console.log(`Aviso a ${m}: ${res.successCount}/${tokens.length}`);
      } catch (e) { console.warn(`Aviso a ${m}: ${e.message}`); }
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
