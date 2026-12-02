// Borrar una liga entera: todo lo que cuelga de ligas/{código}, sus invitaciones y su código en
// «Mis ligas» de cada usuario. Lo usa el árbitro (cuando el admin lo pide en la app) y la acción manual.
import { FieldValue } from "firebase-admin/firestore";

export async function borrarLiga(db, codigo) {
  const ref = db.doc("ligas/" + codigo);
  if (!(await ref.get()).exists) return null;
  await db.recursiveDelete(ref);
  const inv = await db.collection("invitaciones").where("codigo", "==", codigo).get();
  for (const d of inv.docs) await d.ref.delete();
  const us = await db.collection("usuarios").where("ligas", "array-contains", codigo).get();
  for (const d of us.docs) await d.ref.update({ ligas: FieldValue.arrayRemove(codigo) });
  return { invitaciones: inv.size, usuarios: us.size };
}
