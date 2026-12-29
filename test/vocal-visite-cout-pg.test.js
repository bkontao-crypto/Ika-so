// Migration 147 : message vocal privé, visite sur place (deux personnes, expiration, retrait si l'annonce change), coût d'entrée.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { parseVoice, byteRange } from "../server/lib/voice.js";
import { entryCost } from "../public/js/shared/entry-cost.js";

const webm = "data:audio/webm;codecs=opus;base64," + Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4, 5, 6]).toString("base64");
const png = "data:image/png;base64," + Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]).toString("base64");

test("vocal : format et durée contrôlés, plages d'octets", () => {
  assert.equal(parseVoice({ dataUrl: webm, duration: 4 }).mimeType, "audio/webm");
  assert.throws(() => parseVoice({ dataUrl: "data:audio/webm;base64,aGVsbG8gaGVsbG8=", duration: 4 }));
  assert.throws(() => parseVoice({ dataUrl: webm, duration: 500 }));
  assert.throws(() => parseVoice({ dataUrl: "data:text/html;base64,aGVsbG8=", duration: 4 }));
  assert.equal(byteRange(undefined, 10), null);
});

test("coût d'entrée : total des seuls montants déclarés, locations seulement", () => {
  const c = entryCost({ transactionType: "Location", price: 100_000, depositMonths: 2, advanceMonths: 3, agencyFee: null });
  assert.equal(c.total, 500_000);
  assert.deepEqual(c.missing, ["commission"]);
  assert.equal(entryCost({ transactionType: "Vente", price: 1, depositMonths: 2 }), null);
});

test("vocal : envoi et écoute réservés aux participants", { skip }, async (t) => {
  const { db, register, client } = await pgSetup(t, {});
  const a = await register(); const b = await register(); const c = await register();
  await db.query("insert into ika_publications (id, user_id, content) values ('p1', $1, 'Bien')", [a.id]);
  await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t1', 'p1', $1, $2)", [a.id, b.id]);
  const sent = await b.call("/api/me/threads/t1/messages", "POST", { body: "", voice: { dataUrl: webm, duration: 7 } });
  assert.ok(sent.status < 300, JSON.stringify(sent.body));
  const thread = await a.call("/api/me/threads/t1");
  const message = thread.body.messages.find((m) => m.voice);
  assert.equal(message.voice.duration, 7);
  assert.equal((await a.call(message.voice.url)).status, 200);
  assert.equal((await c.call(message.voice.url)).status, 404);
  assert.equal((await client()(message.voice.url)).status, 401);
  // La pièce jointe traverse le même relais que le vocal.
  const file = await b.call("/api/me/threads/t1/messages", "POST", { body: "", attachment: { name: "plan.png", dataUrl: png } });
  assert.equal(file.status, 201, JSON.stringify(file.body));
  assert.equal((await db.query("select count(*)::int as n from ika_message_attachments"))[0].n, 1);
});

test("vocal : envoyé sur Storage, repli en base s'il refuse, mis en file à l'effacement", { skip }, async (t) => {
  const objects = new Map();
  let refuse = false;
  const fileStorage = {
    upload: async ({ bucket, folder, buffer }) => {
      if (refuse) throw Object.assign(new Error("refus"), { status: 400 });
      objects.set(`${bucket}/${folder}/a.webm`, buffer);
      return { bucket, objectKey: `${folder}/a.webm` };
    },
    download: async ({ bucket, objectKey }) => ({ buffer: objects.get(`${bucket}/${objectKey}`) }),
    remove: async () => {},
  };
  const { db, register } = await pgSetup(t, { fileStorage });
  const a = await register(); const b = await register();
  await db.query("insert into ika_publications (id, user_id, content) values ('p1', $1, 'Bien')", [a.id]);
  await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t1', 'p1', $1, $2)", [a.id, b.id]);
  const send = () => b.call("/api/me/threads/t1/messages", "POST", { body: "", voice: { dataUrl: webm, duration: 3 } });
  assert.equal((await send()).status, 201);
  refuse = true;
  assert.equal((await send()).status, 201);
  const rows = await db.query("select storage_key, octet_length(content) as n from ika_message_voices order by storage_key nulls last");
  assert.match(rows[0].storage_key, /^supabase:message-attachments\/voices\/t1\//);
  assert.equal(rows[0].n, 0);
  assert.equal(rows[1].storage_key, null);
  assert.ok(rows[1].n > 0);
  for (const message of (await a.call("/api/me/threads/t1")).body.messages.filter((m) => m.voice)) assert.equal((await a.call(message.voice.url)).status, 200);
  await db.query("delete from ika_message_voices");
  assert.equal((await db.query("select count(*)::int as n from ika_storage_deletions"))[0].n, 1);
});

test("visite sur place : demande, rapport, seconde personne, badge public, retrait si l'annonce change", { skip }, async (t) => {
  const { db, register, client, publish } = await pgSetup(t, {});
  const owner = await register(); const other = await register();
  const agent = await register({ role: "SUPERADMIN" }); const boss = await register({ role: "SUPERADMIN" });
  const listing = await publish(owner.id);
  const base = `/api/listings/${listing}/inspection`;

  assert.equal((await other.call(base, "POST", {})).status, 404);
  const asked = await owner.call(base, "POST", {});
  assert.equal(asked.status, 201, JSON.stringify(asked.body));
  assert.equal((await owner.call(base, "POST", {})).status, 409);
  const id = asked.body.id;

  assert.equal((await owner.call("/api/staff/inspections")).status, 403);
  const report = { exists: true, addressOk: true, descriptionOk: true, water: true, electricity: false, latitude: 12.6, longitude: -8, photos: [png] };
  assert.equal((await agent.call(`/api/staff/inspections/${id}/report`, "POST", { ...report, photos: [] })).status, 400);
  const sent = await agent.call(`/api/staff/inspections/${id}/report`, "POST", report);
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.equal((await client()(base)).body.visit, null, "rien de public avant validation");
  const ok = await boss.call(`/api/staff/inspections/${id}/decision`, "POST", { action: "APPROVE" });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));

  const view = (await client()(base)).body;
  assert.ok(view.visit.visitedAt);
  assert.ok(!JSON.stringify(view).includes("12.6"), "la position reste privée");
  assert.equal((await client()(view.visit.photos[0])).status, 200);
  assert.ok((await client()(`/api/listings/${listing}`)).body.visitedAt);

  await db.query("update ika_listing_inspections set expires_at = now() - interval '1 day' where id = $1", [id]);
  assert.equal((await client()(base)).body.visit, null);
  assert.equal((await client()(view.visit.photos[0])).status, 404);
});

test("coût d'entrée et badge : saisis à la publication, ignorés en vente ; le badge tombe si le bien change", { skip }, async (t) => {
  const { db, register, client } = await pgSetup(t, {});
  const owner = await register({ phone: "+22370000001" });
  await db.query("insert into ika_advertiser_applications (id, user_id, type, status, display_role_requested, data) values ('aa1', $1, 'PARTICULIER', 'APPROVED', 'Propriétaire direct', '{}'::jsonb)", [owner.id]);
  const body = {
    title: "Villa à louer Badalabougou", category: "Maison", transactionType: "Location", price: 100_000, neighborhood: "Badalabougou", surfaceLabel: "200 m²",
    description: "Maison avec cour, eau et électricité.", imageUrls: [png], bedrooms: 3, bathrooms: 2, furnished: false, roadAccess: "Piste", declaredDocument: "Bail",
    depositMonths: "2", advanceMonths: "3", agencyFee: "",
  };
  const bad = await owner.call("/api/listings", "POST", { ...body, depositMonths: "99" });
  assert.equal(bad.status, 400, JSON.stringify(bad.body));
  const created = await owner.call("/api/listings", "POST", body);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.id;
  await db.query("update ika_listings set status = 'PUBLISHED' where id = $1", [id]);
  const item = (await client()(`/api/listings/${id}`)).body;
  assert.deepEqual([item.depositMonths, item.advanceMonths, item.agencyFee], [2, 3, null]);

  await db.query("insert into ika_listing_inspections (id, listing_id, requested_by, status, visited_at, expires_at) values ('vi1', $1, $2, 'APPROVED', now(), now() + interval '90 days')", [id, owner.id]);
  const main = (modules) => db.query("insert into ika_superadmin_settings (key, value) values ('main', $1::jsonb) on conflict (key) do update set value = excluded.value", [JSON.stringify({ modules })]);
  await main({ entryCost: false });
  const kept = await owner.call(`/api/listings/${id}`, "PUT", { ...body, depositMonths: "9", imageUrls: [item.imageUrl] });
  assert.ok(kept.status < 300, JSON.stringify(kept.body));
  assert.equal((await db.query("select deposit_months from ika_listings where id = $1", [id]))[0].deposit_months, 2);
  await main({});
  const edited = await owner.call(`/api/listings/${id}`, "PUT", { ...body, transactionType: "Vente", neighborhood: "Kalaban Coura", imageUrls: [item.imageUrl] });
  assert.ok(edited.status < 300, JSON.stringify(edited.body));
  const row = (await db.query("select deposit_months, advance_months from ika_listings where id = $1", [id]))[0];
  assert.deepEqual([row.deposit_months, row.advance_months], [null, null]);
  assert.equal((await db.query("select status from ika_listing_inspections where id = 'vi1'"))[0].status, "REVOKED");
});

test("proxy : 1 par défaut sur Render, la valeur posée l'emporte, rien ailleurs", async () => {
  const { getConfig } = await import("../server/config.js");
  assert.equal(getConfig({ RENDER: "true" }).trustProxy, 1);
  assert.equal(getConfig({ RENDER: "true", TRUST_PROXY: "2" }).trustProxy, 2);
  assert.equal(getConfig({}).trustProxy, false);
});

test("interrupteurs : ouverts par défaut ; coupés, les écritures sont refusées et les données conservées", { skip }, async (t) => {
  const { db, register, client, publish } = await pgSetup(t, {});
  const owner = await register(); const buyer = await register(); const boss = await register({ role: "SUPERADMIN" });
  const listing = await publish(owner.id);
  await db.query("insert into ika_threads (id, listing_id, owner_id, visitor_id) values ('t1', $1, $2, $3)", [listing, owner.id, buyer.id]);
  const set = async (modules) => assert.equal((await boss.call("/api/staff/superadmin-settings/main", "PUT", { value: { modules } })).status, 200);
  const voice = { body: "", voice: { dataUrl: webm, duration: 3 } };

  await set({ voice: false, visits: false, entryCost: false, compare: false });
  assert.deepEqual((await client()("/api/superadmin-settings/public")).body.modules, { voice: false, visits: false, entryCost: false, compare: false });
  assert.equal((await buyer.call("/api/me/threads/t1/messages", "POST", voice)).status, 403);
  assert.equal((await buyer.call("/api/me/threads/t1/messages", "POST", { body: "Message écrit" })).status, 201);
  assert.equal((await owner.call(`/api/listings/${listing}/inspection`, "POST", {})).status, 403);
  await db.query("insert into ika_listing_inspections (id, listing_id, requested_by, status, visited_at, expires_at) values ('vi1', $1, $2, 'APPROVED', now(), now() + interval '90 days')", [listing, owner.id]);
  assert.equal((await client()(`/api/listings/${listing}/inspection`)).body.visit, null);

  await set({});
  assert.equal((await buyer.call("/api/me/threads/t1/messages", "POST", voice)).status, 201);
  assert.ok((await client()(`/api/listings/${listing}/inspection`)).body.visit, "le badge revient : rien n'a été effacé");
});
