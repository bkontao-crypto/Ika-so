import { applyFamilies } from "./rules.js";

/** Relit les familles avant chaque contrôle : un changement vaut aussitôt, sur toutes les instances. */
export async function refreshFamilies(db) {
  applyFamilies(await db.query("select label, family from ika_categories where family is not null").catch(() => []));
}
