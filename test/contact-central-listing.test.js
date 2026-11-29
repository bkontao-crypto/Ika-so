// Mode de contact par annonce : droits, validation, journal. Faux accès base en mémoire.
import test from "node:test";
import assert from "node:assert/strict";
import { createListingContact } from "../server/services/contact-central-listing.js";

function make({ members = ["adm1"], row = { id: "l1", title: "Villa", owner_id: "owner1", contact_mode: null, contact_custom_phone: null, contact_custom_whatsapp: null } } = {}) {
  const state = { row: row ? { ...row } : null, audit: [], updates: [] };
  const db = { async query(sql, params) {
    const s = sql.replace(/\s+/g, " ");
    if (/from ika_listings where id/.test(s)) return state.row && state.row.id === params[0] ? [state.row] : [];
    if (/update ika_listings set contact_mode/.test(s)) { state.updates.push(params); Object.assign(state.row, { contact_mode: params[1], contact_custom_phone: params[2], contact_custom_whatsapp: params[3] }); return []; }
    throw new Error(`requête inattendue : ${s.slice(0, 100)}`);
  } };
  const roles = { sup1: "SUPERADMIN", adm1: "ADMIN", adm2: "ADMIN", mod1: "MODERATOR", owner1: "USER" };
  const accounts = { async requireStaff(id, min) {
    const role = roles[id] ?? "USER";
    const rank = { USER: 0, MODERATOR: 1, ADMIN: 2, SUPERADMIN: 3 };
    if (rank[role] < rank[min]) throw Object.assign(new Error("Réservé aux administrateurs."), { status: 403 });
    return { staff_role: role };
  } };
  const contactCentral = { async deskMembers() { return members; }, async forListing() { return { active: true, mode: "CENTRAL", routing: "CENTRAL", category: "STANDARD", phone: "+22370000000", whatsapp: "+22370000000" }; } };
  const moderationAudit = { async log(actor, entry) { state.audit.push({ actor, entry }); } };
  return { lc: createListingContact({ db, accounts, contactCentral, moderationAudit }), state };
}

test("droits : Superadmin et admin habilité (boîte commune) seulement ; admin non désigné, modérateur et propriétaire refusés", async () => {
  const { lc, state } = make();
  assert.equal((await lc.getListingContact("sup1", "l1")).listingId, "l1");
  assert.equal((await lc.getListingContact("adm1", "l1")).listingId, "l1");
  for (const who of ["adm2", "mod1", "owner1"]) {
    await assert.rejects(() => lc.getListingContact(who, "l1"), (e) => e.status === 403, who);
    await assert.rejects(() => lc.setListingContact(who, "l1", { mode: "CENTRAL" }), (e) => e.status === 403, who);
  }
  assert.equal(state.updates.length, 0);
});

test("lecture : état de l'annonce et mode effectif", async () => {
  const { lc } = make();
  const out = await lc.getListingContact("sup1", "l1");
  assert.deepEqual([out.mode, out.customPhone, out.effective.mode, out.effective.category], [null, null, "CENTRAL", "STANDARD"]);
  await assert.rejects(() => lc.getListingContact("sup1", "inconnue"), (e) => e.status === 404);
});

test("mode personnalisé : téléphone normalisé, WhatsApp facultatif, journal avant/après", async () => {
  const { lc, state } = make();
  const out = await lc.setListingContact("adm1", "l1", { mode: "CUSTOM", customPhone: "00223 72 22 22 22", customWhatsapp: "" });
  assert.deepEqual(out, { listingId: "l1", mode: "CUSTOM", customPhone: "+22372222222", customWhatsapp: null });
  assert.deepEqual(state.audit[0].entry.details.before, { mode: null, customPhone: null, customWhatsapp: null });
  assert.equal(state.audit[0].entry.details.after.customPhone, "+22372222222");
  assert.equal(state.audit[0].entry.targetId, "l1");
  assert.equal(state.audit[0].actor, "adm1");
});

test("validation : mode inconnu, téléphone personnalisé absent ou invalide, WhatsApp invalide : rien n'est écrit", async () => {
  const { lc, state } = make();
  await assert.rejects(() => lc.setListingContact("sup1", "l1", { mode: "AUTRE" }), (e) => e.status === 400);
  await assert.rejects(() => lc.setListingContact("sup1", "l1", { mode: "CUSTOM", customPhone: "" }), (e) => e.status === 400);
  await assert.rejects(() => lc.setListingContact("sup1", "l1", { mode: "CUSTOM", customPhone: "70000000" }), (e) => e.status === 400);
  await assert.rejects(() => lc.setListingContact("sup1", "l1", { mode: "CUSTOM", customPhone: "+22370000000", customWhatsapp: "abc" }), (e) => e.status === 400);
  assert.equal(state.updates.length, 0);
  assert.equal(state.audit.length, 0);
});

test("autres modes : les coordonnées personnalisées sont effacées ; mode vide = règle par défaut de la catégorie", async () => {
  const { lc, state } = make({ row: { id: "l1", title: "V", owner_id: "o", contact_mode: "CUSTOM", contact_custom_phone: "+22372222222", contact_custom_whatsapp: "+22373333333" } });
  assert.deepEqual(await lc.setListingContact("sup1", "l1", { mode: "OWNER", customPhone: "+22379999999" }), { listingId: "l1", mode: "OWNER", customPhone: null, customWhatsapp: null });
  assert.deepEqual(await lc.setListingContact("sup1", "l1", { mode: "" }), { listingId: "l1", mode: null, customPhone: null, customWhatsapp: null });
  assert.equal(state.row.contact_custom_phone, null);
  assert.equal(state.audit.length, 2);
});
