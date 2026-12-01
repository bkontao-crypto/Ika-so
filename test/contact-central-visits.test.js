// Visites centralisées et lead côté IKA SÔ : faux accès base en mémoire.
import test from "node:test";
import assert from "node:assert/strict";
import { createCentralVisits } from "../server/services/contact-central-visits.js";
import { createContactCentral } from "../server/services/contact-central.js";
import { brand } from "../server/lib/brand.js";

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString();
function make({ central = true, members = ["adm1", "sup1"], blocked = false, pending = 0, same = false, listing = { id: "l1", owner_id: "owner1", title: "Villa Bamako", status: "PUBLISHED", visibility: "PUBLIC", expires_at: null }, visits = [] } = {}) {
  const state = { visits: [...visits], notes: [], baseCalls: [], updates: [] };
  const db = { async query(sql, params) {
    const s = sql.replace(/\s+/g, " ");
    if (/select id, owner_id, title, status, visibility, expires_at from ika_listings/.test(s)) return listing && listing.id === params[0] ? [listing] : [];
    if (/from ika_user_blocks where blocker_id = any/.test(s)) return blocked ? [{ x: 1 }] : [];
    if (/count\(\*\)::int as n from ika_visit_requests where requester_id/.test(s)) return [{ n: pending }];
    if (/select 1 from ika_visit_requests where requester_id/.test(s)) return same ? [{ x: 1 }] : [];
    if (/insert into ika_visit_requests/.test(s)) { state.visits.push({ id: params[0], listing_id: params[1], requester_id: params[2], owner_id: params[3], central: /,true\)/.test(s), status: "PENDING", title: listing?.title }); return []; }
    if (/from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.id/.test(s)) return state.visits.filter((v) => v.id === params[0]);
    if (/update ika_visit_requests set status/.test(s)) { state.updates.push([params[0], params[1], params[2]]); return []; }
    if (/select id, owner_id, requester_id from ika_visit_requests where central/.test(s)) return state.visits.filter((v) => v.central && (v.owner_id === params[0] || v.requester_id === params[0]));
    if (/count\(\*\)::int as n from ika_visit_requests where central/.test(s)) return [{ n: state.visits.filter((v) => v.central && v.owner_id === params[0] && v.requester_id !== params[0] && v.status === "PENDING").length }];
    if (/from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.central/.test(s)) return state.visits.filter((v) => v.central).map((v) => ({ ...v, requester_name: "Demandeur", owner_name: "Propriétaire" }));
    throw new Error(`requête inattendue : ${s.slice(0, 120)}`);
  } };
  const contactCentral = { async messagingRoute() { return { central }; }, async deskMembers() { return members; } };
  const accounts = { async ensureProfile(id) { return { id }; }, assertCanPublish() {}, async requireStaff(id) { if (!["adm1", "sup1", "adm2"].includes(id)) throw Object.assign(new Error("Accès refusé."), { status: 403 }); } };
  const notify = async (userId, note) => { state.notes.push({ userId, ...note }); };
  const baseCall = (name) => async (...a) => { state.baseCalls.push([name, ...a]); return { base: name }; };
  return { v: createCentralVisits({ db, accounts, contactCentral, notify }), state, baseCall };
}
const input = () => ({ proposedAt: inDays(3), note: "Samedi matin" });

test("annonce non couverte : la demande de visite d'origine est utilisée, rien n'est écrit", async () => {
  const { v, state, baseCall } = make({ central: false });
  assert.deepEqual(await v.requestVisit(baseCall("visit"), "vis1", "l1", input()), { base: "visit" });
  assert.equal(state.visits.length + state.notes.length, 0);
});

test("annonce couverte : demande marquée centrale, la boîte commune est prévenue, le propriétaire jamais", async () => {
  const { v, state, baseCall } = make();
  const out = await v.requestVisit(baseCall("visit"), "vis1", "l1", input());
  assert.ok(out.id);
  assert.equal(state.visits[0].central, true);
  assert.equal(state.visits[0].owner_id, "owner1");
  assert.deepEqual(state.notes.map((n) => n.userId).sort(), ["adm1", "sup1"]);
  assert.ok(!state.notes.some((n) => n.userId === "owner1"));
  assert.equal(state.baseCalls.length, 0);
});

test("mêmes règles que l'original : date, limites, doublon, blocage, propre annonce, annonce masquée, boîte vide", async () => {
  const f = async () => 0;
  await assert.rejects(() => make().v.requestVisit(f, "vis1", "l1", { proposedAt: "pas une date" }), (e) => e.status === 400);
  await assert.rejects(() => make().v.requestVisit(f, "vis1", "l1", { proposedAt: new Date(Date.now() + 60000).toISOString() }), (e) => e.status === 400);
  await assert.rejects(() => make().v.requestVisit(f, "vis1", "l1", { proposedAt: inDays(90) }), (e) => e.status === 400);
  await assert.rejects(() => make({ pending: 3 }).v.requestVisit(f, "vis1", "l1", input()), (e) => e.status === 409);
  await assert.rejects(() => make({ same: true }).v.requestVisit(f, "vis1", "l1", input()), (e) => e.status === 409);
  await assert.rejects(() => make({ blocked: true }).v.requestVisit(f, "vis1", "l1", input()), (e) => e.status === 403);
  await assert.rejects(() => make().v.requestVisit(f, "owner1", "l1", input()), (e) => e.status === 400);
  await assert.rejects(() => make({ listing: { id: "l1", owner_id: "o", title: "t", status: "DRAFT", visibility: "PUBLIC", expires_at: null } }).v.requestVisit(f, "vis1", "l1", input()), (e) => e.status === 404);
  await assert.rejects(() => make({ listing: { id: "l1", owner_id: "o", title: "t", status: "PUBLISHED", visibility: "PUBLIC", expires_at: new Date(Date.now() - 1000).toISOString() } }).v.requestVisit(f, "vis1", "l1", input()), (e) => e.status === 404);
  const empty = make({ members: [] });
  await assert.rejects(() => empty.v.requestVisit(f, "vis1", "l1", input()), (e) => e.status === 400);
  assert.equal(empty.state.visits.length, 0);
});

const central = { id: "v1", listing_id: "l1", owner_id: "owner1", requester_id: "vis1", central: true, status: "PENDING", title: "Villa Bamako" };

test("réponse à une demande centrale : boîte commune seulement, propriétaire et demandeur refusés, demandeur prévenu", async () => {
  const { v, state, baseCall } = make({ visits: [{ ...central }] });
  await assert.rejects(() => v.answerVisit(baseCall("answer"), "owner1", "v1", { accept: true }), (e) => e.status === 403);
  await assert.rejects(() => v.answerVisit(baseCall("answer"), "vis1", "v1", { accept: true }), (e) => e.status === 403);
  await assert.rejects(() => v.answerVisit(baseCall("answer"), "adm2", "v1", { accept: true }), (e) => e.status === 403); // admin non désigné
  assert.deepEqual(await v.answerVisit(baseCall("answer"), "adm1", "v1", { accept: true, note: "Rendez-vous confirmé" }), { ok: true });
  assert.deepEqual(state.updates[0], ["v1", "ACCEPTED", "Rendez-vous confirmé"]);
  assert.equal(state.notes[0].userId, "vis1");
  assert.equal(state.baseCalls.length, 0);
});

test("refus sans motif, demande déjà traitée, demande personnelle : règles d'origine conservées", async () => {
  const a = make({ visits: [{ ...central }] });
  await assert.rejects(() => a.v.deskAnswerVisit("adm1", "v1", { accept: false, note: "" }), (e) => e.status === 400);
  const b = make({ visits: [{ ...central, status: "ACCEPTED" }] });
  await assert.rejects(() => b.v.deskAnswerVisit("adm1", "v1", { accept: true }), (e) => e.status === 409);
  const p = make({ visits: [{ ...central, id: "v2", central: false }] });
  assert.deepEqual(await p.v.answerVisit(p.baseCall("answer"), "owner1", "v2", { accept: true }), { base: "answer" });
  await assert.rejects(() => p.v.deskAnswerVisit("adm1", "v2", { accept: true }), (e) => e.status === 404);
});

test("liste de la boîte commune et vues personnelles", async () => {
  const { v } = make({ visits: [{ ...central }, { ...central, id: "v2", owner_id: "owner1", requester_id: "vis2", central: false }] });
  assert.deepEqual((await v.deskVisits("sup1")).map((x) => x.id), ["v1"]);
  await assert.rejects(() => v.deskVisits("owner1"), (e) => e.status === 403);
  const list = async () => [{ id: "v1", otherName: "Demandeur" }, { id: "v2", otherName: "Autre" }];
  assert.deepEqual((await v.personalVisits(list, "owner1")).map((x) => x.id), ["v2"]);
  assert.deepEqual((await v.personalVisits(list, "vis1")).map((x) => [x.id, x.otherName]), [["v1", brand()], ["v2", "Autre"]]);
  assert.equal((await v.personalUnread(async () => ({ visits: 2 }), "owner1")).visits, 1);
});

// ---- Lead CRM ----
function makeLead({ setting, category = { premium: false, agency: false, advertiser: false }, members = ["adm1"] } = {}) {
  const db = { async query(sql) {
    const s = sql.replace(/\s+/g, " ");
    if (/from ika_profiles p where p.user_id/.test(s)) return [category];
    if (/from ika_listings where id/.test(s)) return [{ owner_id: "owner1", contact_mode: null, contact_custom_phone: null, contact_custom_whatsapp: null }];
    if (/join ika_users u on u.id = p.user_id and u.deleted_at is null where p.user_id = any/.test(s)) return members.map((user_id) => ({ user_id }));
    if (/p.staff_role = 'SUPERADMIN'/.test(s)) return members.map((user_id) => ({ user_id }));
    throw new Error(`requête inattendue : ${s.slice(0, 100)}`);
  } };
  const cc = createContactCentral({ db, superadminSettings: { async get() { return setting; }, async set() {} }, accounts: {} });
  const created = [];
  const base = async (advertiserId, input) => { created.push({ advertiserId, input }); return { id: "lead1" }; };
  return { cc, base, created };
}
const ON = { enabled: true, categories: { STANDARD: true }, central: { phone: "+22370000000" }, recipients: ["adm1"] };
const AUTO_LISTING = { listingId: "l1", source: "CALL", status: "NEW", notes: "Contact depuis la fiche annonce (CALL)" };
const AUTO_PROFILE = { source: "WHATSAPP", status: "NEW", notes: "Contact depuis le profil public (WHATSAPP)", contactName: null };

test("lead automatique : réglage éteint, le propriétaire le reçoit comme avant", async () => {
  const { cc, base, created } = makeLead({ setting: undefined });
  await cc.wrapLeadCreate(base, "owner1", AUTO_LISTING);
  assert.equal(created[0].advertiserId, "owner1");
  assert.equal(created[0].input.notes, "Contact depuis la fiche annonce (CALL)");
});

test("lead automatique d'un contact centralisé (annonce et profil) : créé pour la boîte commune, jamais pour le propriétaire", async () => {
  const { cc, base, created } = makeLead({ setting: ON });
  await cc.wrapLeadCreate(base, "owner1", AUTO_LISTING);
  await cc.wrapLeadCreate(base, "owner1", AUTO_PROFILE);
  assert.deepEqual(created.map((c) => c.advertiserId), ["adm1", "adm1"]);
  assert.match(created[0].input.notes, /^Contact centralisé : Contact depuis la fiche annonce \(CALL\) \(annonce l1\)$/);
  assert.match(created[1].input.notes, /\(profil owner1\)$/);
});

test("lead saisi à la main par un annonceur : jamais redirigé", async () => {
  const { cc, base, created } = makeLead({ setting: ON });
  await cc.wrapLeadCreate(base, "owner1", { listingId: "l1", source: "manual", status: "NEW", notes: "Appel reçu hier" });
  await cc.wrapLeadCreate(base, "owner1", { source: "CALL", notes: "Mon prospect" });
  assert.deepEqual(created.map((c) => c.advertiserId), ["owner1", "owner1"]);
});

test("lead centralisé sans aucun membre : aucun lead, jamais le propriétaire", async () => {
  const { cc, base, created } = makeLead({ setting: { ...ON, recipients: [] }, members: [] });
  assert.equal(await cc.wrapLeadCreate(base, "owner1", AUTO_LISTING), null);
  assert.equal(created.length, 0);
});
