// Boîte commune des contacts centralisés : routage, exclusion du propriétaire, réponses tracées. Faux accès base en mémoire.
import test from "node:test";
import assert from "node:assert/strict";
import { createCentralDesk } from "../server/services/contact-central-desk.js";
import { brand } from "../server/lib/brand.js";

function make({ central = true, members = ["adm1", "sup1"], blocked = false, recent = 0, listing = { id: "l1", owner_id: "owner1", title: "Villa Bamako", status: "PUBLISHED", visibility: "PUBLIC" }, threads = [] } = {}) {
  const state = { threads: [...threads], messages: [], notes: [], updates: [], baseCalls: [], transactions: 0 };
  const db = { async query(sql, params) {
    const s = sql.replace(/\s+/g, " ");
    if (/select central from ika_threads where listing_id/.test(s)) return state.threads.filter((t) => t.listing_id === params[0] && t.visitor_id === params[1]).map((t) => ({ central: t.central }));
    if (/select central from ika_threads where publication_id/.test(s)) return [];
    if (/select id, owner_id, title, status, visibility, expires_at from ika_listings/.test(s)) return listing && listing.id === params[0] ? [listing] : [];
    if (/from ika_user_blocks where blocker_id = any/.test(s)) return blocked ? [{ "?column?": 1 }] : [];
    if (/count\(\*\)::int as n from ika_messages/.test(s)) return [{ n: recent }];
    if (/insert into ika_threads \(id, listing_id, owner_id, visitor_id, central\)/.test(s)) {
      let t = state.threads.find((x) => x.listing_id === params[1] && x.visitor_id === params[3]);
      if (!t) { t = { id: params[0], listing_id: params[1], owner_id: params[2], visitor_id: params[3], central: true, title: listing?.title, owner_read_at: null, last_message_at: 0 }; state.threads.push(t); }
      return [{ id: t.id, central: t.central }];
    }
    if (/insert into ika_messages/.test(s)) { state.messages.push({ id: params[0], thread_id: params[1], sender_id: params[2], body: params[3] }); return []; }
    if (/update ika_threads set last_message_at = now\(\), visitor_read_at/.test(s)) { state.updates.push(["visitor_read", params[0]]); return []; }
    if (/update ika_threads set last_message_at = now\(\), owner_read_at/.test(s)) { state.updates.push(["owner_read", params[0]]); return []; }
    if (/update ika_threads set owner_read_at = now\(\) where id/.test(s)) { state.updates.push(["desk_open", params[0]]); return []; }
    if (/select t\.id, t\.central, t\.owner_id, t\.visitor_id/.test(s)) return state.threads.filter((t) => t.id === params[0]);
    if (/select id, owner_id, visitor_id from ika_threads where central/.test(s)) return state.threads.filter((t) => t.central && (t.owner_id === params[0] || t.visitor_id === params[0]));
    if (/count\(\*\)::int as n from ika_threads t where t\.central/.test(s)) return [{ n: state.threads.filter((t) => t.central && t.owner_id === params[0] && t.visitor_id !== params[0] && !t.owner_read_at).length }];
    if (/from ika_threads t left join ika_listings l on l\.id = t\.listing_id left join ika_publications pb on pb\.id = t\.publication_id where t\.central/.test(s)) return state.threads.filter((t) => t.central).map((t) => ({ ...t, last_body: "bonjour", visitor_name: "Visiteur", owner_name: "Propriétaire", unread: !t.owner_read_at }));
    if (/from ika_messages m where m\.thread_id/.test(s)) return state.messages.filter((m) => m.thread_id === params[0]).map((m) => ({ ...m, author: m.sender_id === "vis1" ? "Visiteur" : "Agent IKA" }));
    throw new Error(`requête inattendue : ${s.slice(0, 120)}`);
  } };
  db.transaction = async (fn) => { state.transactions += 1; return fn({ query: db.query.bind(db) }); };
  const contactCentral = { async messagingRoute() { return { central }; }, async deskMembers() { return members; } };
  const accounts = {
    async ensureProfile(id) { return { id }; }, assertCanPublish() {},
    async requireStaff(id) { if (!["adm1", "sup1", "adm2"].includes(id)) throw Object.assign(new Error("Accès refusé."), { status: 403 }); },
  };
  const notify = async (userId, note) => { state.notes.push({ userId, ...note }); };
  const baseCall = (name, out = { base: name }) => async (...args) => { state.baseCalls.push([name, ...args]); return out; };
  return { desk: createCentralDesk({ db, accounts, contactCentral, notify }), state, baseCall };
}

test("annonce non couverte : la messagerie d'origine est utilisée, rien n'est écrit", async () => {
  const { desk, state, baseCall } = make({ central: false });
  assert.deepEqual(await desk.sendToListing(baseCall("send"), "vis1", "l1", "Bonjour"), { base: "send" });
  assert.equal(state.threads.length, 0);
  assert.equal(state.notes.length, 0);
});

test("annonce couverte : fil central, message du visiteur, la boîte commune est prévenue et le propriétaire jamais", async () => {
  const { desk, state, baseCall } = make();
  const out = await desk.sendToListing(baseCall("send"), "vis1", "l1", "Est-elle disponible ?");
  assert.ok(out.threadId);
  assert.equal(state.baseCalls.length, 0);
  assert.equal(state.threads[0].central, true);
  assert.equal(state.threads[0].owner_id, "owner1"); // propriétaire réel enregistré sur le fil, sans accès
  assert.deepEqual(state.messages.map((m) => [m.sender_id, m.body]), [["vis1", "Est-elle disponible ?"]]);
  assert.deepEqual(state.notes.map((n) => n.userId).sort(), ["adm1", "sup1"]);
  assert.ok(!state.notes.some((n) => n.userId === "owner1"));
});

test("fil personnel déjà ouvert avec le propriétaire : il continue comme avant", async () => {
  const { desk, state, baseCall } = make({ threads: [{ id: "th0", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: false }] });
  assert.deepEqual(await desk.sendToListing(baseCall("send"), "vis1", "l1", "Merci"), { base: "send" });
  assert.equal(state.messages.length, 0);
});

test("aucun membre de la boîte commune : refus clair, rien d'écrit, jamais vers le propriétaire", async () => {
  const { desk, state, baseCall } = make({ members: [] });
  await assert.rejects(() => desk.sendToListing(baseCall("send"), "vis1", "l1", "Bonjour"), (e) => e.status === 400);
  assert.equal(state.threads.length + state.messages.length + state.notes.length, 0);
});

test("visiteur bloqué par la boîte commune, limite horaire, message trop court, propre annonce, annonce masquée", async () => {
  await assert.rejects(() => make({ blocked: true }).desk.sendToListing(async () => 0, "vis1", "l1", "Bonjour"), (e) => e.status === 403);
  await assert.rejects(() => make({ recent: 30 }).desk.sendToListing(async () => 0, "vis1", "l1", "Bonjour"), (e) => e.status === 429);
  await assert.rejects(() => make().desk.sendToListing(async () => 0, "vis1", "l1", "x"), (e) => e.status === 400);
  await assert.rejects(() => make().desk.sendToListing(async () => 0, "owner1", "l1", "Bonjour"), (e) => e.status === 400);
  await assert.rejects(() => make({ listing: { id: "l1", owner_id: "o", title: "t", status: "DRAFT", visibility: "PUBLIC" } }).desk.sendToListing(async () => 0, "vis1", "l1", "Bonjour"), (e) => e.status === 404);
});

test("réponse du visiteur dans un fil central : la boîte commune est prévenue, le propriétaire jamais", async () => {
  const { desk, state, baseCall } = make({ threads: [{ id: "th1", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: true, title: "Villa Bamako" }] });
  await desk.reply(baseCall("reply"), "vis1", "th1", "Et le prix ?");
  assert.equal(state.baseCalls.length, 0);
  assert.deepEqual(state.notes.map((n) => n.userId).sort(), ["adm1", "sup1"]);
});

test("le propriétaire réel ne peut pas répondre dans un fil central ; un fil personnel suit la messagerie d'origine", async () => {
  const central = make({ threads: [{ id: "th1", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: true, title: "V" }] });
  await assert.rejects(() => central.desk.reply(central.baseCall("reply"), "owner1", "th1", "Bonjour"), (e) => e.status === 403);
  const perso = make({ threads: [{ id: "th2", listing_id: "l2", owner_id: "owner1", visitor_id: "vis1", central: false }] });
  assert.deepEqual(await perso.desk.reply(perso.baseCall("reply"), "owner1", "th2", "Bonjour"), { base: "reply" });
});

test("réponse de la boîte commune : auteur réel conservé, visiteur prévenu, non-membre refusé", async () => {
  const { desk, state } = make({ threads: [{ id: "th1", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: true, title: "Villa Bamako" }] });
  await desk.deskReply("adm1", "th1", "Oui, disponible.");
  assert.deepEqual(state.messages.map((m) => [m.sender_id, m.body]), [["adm1", "Oui, disponible."]]);
  assert.equal(state.notes[0].userId, "vis1");
  assert.ok(state.updates.some((u) => u[0] === "owner_read"));
  await assert.rejects(() => desk.deskReply("adm2", "th1", "Je réponds aussi"), (e) => e.status === 403); // admin non désigné
  await assert.rejects(() => desk.deskReply("owner1", "th1", "Je réponds"), (e) => e.status === 403);
  await assert.rejects(() => desk.deskReply("adm1", "inconnu", "Bonjour"), (e) => e.status === 404);
});

test("liste et détail de la boîte commune : réservés aux membres, auteurs identifiés", async () => {
  const { desk } = make({ threads: [{ id: "th1", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: true, title: "Villa Bamako", owner_read_at: null }, { id: "th9", listing_id: "l9", owner_id: "o", visitor_id: "v", central: false }] });
  await desk.deskReply("adm1", "th1", "Bonjour");
  const list = await desk.deskThreads("sup1");
  assert.deepEqual(list.map((t) => t.id), ["th1"]);
  const detail = await desk.deskThread("sup1", "th1");
  assert.deepEqual(detail.messages.map((m) => [m.fromVisitor, m.author]), [[false, "Agent IKA"]]);
  await assert.rejects(() => desk.deskThreads("adm2"), (e) => e.status === 403);
  await assert.rejects(() => desk.deskThread("owner1", "th1"), (e) => e.status === 403);
  await assert.rejects(() => desk.deskThread("sup1", "th9"), (e) => e.status === 404);
});

test("vues personnelles : propriétaire sans accès au fil central, visiteur voit le nom du site", async () => {
  const { desk } = make({ threads: [{ id: "th1", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: true, title: "V" }, { id: "th2", listing_id: "l2", owner_id: "owner1", visitor_id: "vis2", central: false }] });
  const list = async () => [{ id: "th1", otherName: "Aminata" }, { id: "th2", otherName: "Moussa" }];
  assert.deepEqual((await desk.personalThreads(list, "owner1")).map((t) => t.id), ["th2"]);
  assert.deepEqual((await desk.personalThreads(list, "vis1")).map((t) => [t.id, t.otherName]), [["th1", brand()], ["th2", "Moussa"]]);
  const one = async () => ({ id: "th1", otherName: "Aminata", messages: [] });
  await assert.rejects(() => desk.personalThread(one, "owner1", "th1"), (e) => e.status === 404);
  assert.equal((await desk.personalThread(one, "vis1", "th1")).otherName, brand());
  assert.equal((await desk.personalThread(one, "owner1", "th2")).otherName, "Aminata"); // fil personnel : inchangé
  const counts = async () => ({ notifications: 1, threads: 3, visits: 0 });
  assert.equal((await desk.personalUnread(counts, "owner1")).threads, 2); // le fil central non lu ne compte pas pour le propriétaire
});

test("les écritures de la boîte commune sont regroupées dans une transaction", async () => {
  const visitor = make();
  await visitor.desk.sendToListing(visitor.baseCall("send"), "vis1", "l1", "Bonjour");
  assert.equal(visitor.state.transactions, 1, "création du fil et premier message dans une seule transaction");

  const reply = make({ threads: [{ id: "th1", listing_id: "l1", owner_id: "owner1", visitor_id: "vis1", central: true, title: "Villa Bamako" }] });
  await reply.desk.deskReply("adm1", "th1", "Disponible.");
  assert.equal(reply.state.transactions, 1, "réponse et mise à jour du fil dans une seule transaction");
});

test("un conflit avec un fil personnel concurrent ne doit jamais router le message vers la boîte centrale", async () => {
  // Simule une ligne concurrente non centrale retournée par l'UPSERT après le contrôle préalable.
  let messageWrites = 0;
  const db = {
    async query(sql, params) {
      if (sql.includes("insert into ika_messages")) { messageWrites += 1; return []; }
      if (/select central from ika_threads where listing_id/.test(sql)) return [];
      if (/select id, owner_id, title, status, visibility, expires_at from ika_listings/.test(sql)) return [{ id: "l1", owner_id: "owner1", title: "Villa Bamako", status: "PUBLISHED", visibility: "PUBLIC" }];
      if (/select 1 from ika_user_blocks/.test(sql)) return [];
      if (sql.includes("count(*)::int as n from ika_messages")) return [{ n: 0 }];
      if (/insert into ika_threads/.test(sql)) return [{ id: "th-personal", central: false }];
      throw new Error("requête inattendue");
    },
    transactionCount: 0,
    async transaction(fn) { this.transactionCount += 1; return fn({ query: this.query.bind(this) }); },
  };
  const contactCentral = { async messagingRoute() { return { central: true }; }, async deskMembers() { return ["adm1"]; } };
  const accounts = { async ensureProfile(id) { return { id }; }, assertCanPublish() {}, async requireStaff() {} };
  const desk = createCentralDesk({ db, accounts, contactCentral, notify: async () => { throw new Error("aucune notification attendue"); } });
  await assert.rejects(desk.sendToListing(async () => ({ fallback: true }), "vis1", "l1", "Bonjour"), (e) => e.status === 409);
  assert.equal(db.transactionCount, 1);
  assert.equal(messageWrites, 0);
});
