// Mot de passe oublié, équipes entre comptes, notification du staff : fausse base, on vérifie la logique et le SQL émis.
import test from "node:test";
import assert from "node:assert/strict";
import { createAccounts } from "../server/services/accounts.js";
import { createAdvertiserApplications } from "../server/services/advertiser-applications.js";
import { createReviews } from "../server/services/reviews.js";
import { sha256 } from "../server/lib/security.js";

function fakeDb(handlers = []) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    for (const [re, fn] of handlers) if (re.test(sql)) return fn(sql, params);
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}
const config = { publicUrl: "https://ika.test" };

test("mot de passe oublié : e-mail inconnu = même réponse, rien d'envoyé", async () => {
  const sent = [];
  const acc = createAccounts({ db: fakeDb(), config, sendEmail: async (m) => sent.push(m) });
  assert.deepEqual(await acc.requestPasswordReset({ email: "inconnu@ex.com" }), { sent: true });
  assert.equal(sent.length, 0);
});

test("mot de passe oublié : le lien part par e-mail, seul le hachage du jeton est stocké", async () => {
  const sent = [];
  const db = fakeDb([
    [/select id, email from ika_users where email/, () => [{ id: "u1", email: "awa@ex.com" }]],
    [/select \* from ika_profiles/, () => [{ user_id: "u1", account_status: "ACTIVE" }]],
    [/count\(\*\)::int as n from ika_password_resets/, () => [{ n: 0 }]],
  ]);
  const acc = createAccounts({ db, config, sendEmail: async (m) => sent.push(m) });
  assert.deepEqual(await acc.requestPasswordReset({ email: "Awa@Ex.com " }), { sent: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "awa@ex.com");
  assert.match(sent[0].text, /Bonjour,\n\nVous avez demandé/);
  const token = /token=([\w-]+)/.exec(sent[0].text)[1];
  const insert = db.calls.find((c) => /insert into ika_password_resets/.test(c.sql));
  assert.equal(insert.params[0], sha256(token));
  assert.notEqual(insert.params[0], token);
});

test("mot de passe oublié : un compte sans e-mail reçoit le lien par SMS uniquement si le numéro est vérifié par SMS", async () => {
  const sms = [];
  const db = fakeDb([
    [/select u\.id, u\.email from ika_users u join ika_profiles/, () => [{ id: "u2", email: null }]],
    [/select \* from ika_profiles/, () => [{ user_id: "u2", account_status: "ACTIVE", phone: "+22376123456", phone_verified_at: new Date(), phone_channel: "SMS" }]],
    [/count\(\*\)::int as n from ika_password_resets/, () => [{ n: 0 }]],
  ]);
  const acc = createAccounts({ db, config, sendSms: async (to, message) => sms.push({ to, message }) });
  assert.deepEqual(await acc.requestPasswordReset({ identifier: "+223 76 12 34 56" }), { sent: true });
  assert.equal(sms.length, 1);
  assert.equal(sms[0].to, "+22376123456");
  const token = /token=([\w-]+)/.exec(sms[0].message)[1];
  const insert = db.calls.find((x) => /insert into ika_password_resets/.test(x.sql));
  assert.equal(insert.params[0], sha256(token));
  assert.notEqual(insert.params[0], token);
});

test("mot de passe oublié : numéro non vérifié ou canal non-SMS ne déclenche aucun envoi", async () => {
  const sms = [];
  const db = fakeDb([
    [/select u\.id, u\.email from ika_users u join ika_profiles/, () => [{ id: "u3", email: null }]],
    [/select \* from ika_profiles/, () => [{ user_id: "u3", account_status: "ACTIVE", phone: "+22376123456", phone_verified_at: null, phone_channel: "DEMO" }]],
  ]);
  await createAccounts({ db, config, sendSms: async (...args) => sms.push(args) }).requestPasswordReset({ identifier: "+22376123456" });
  assert.equal(sms.length, 0);
  assert.equal(db.calls.some((x) => /insert into ika_password_resets/.test(x.sql)), false);
});

test("mot de passe oublié : au plus 3 demandes par heure", async () => {
  const sent = [];
  const db = fakeDb([
    [/select id, email from ika_users where email/, () => [{ id: "u1" }]],
    [/select \* from ika_profiles/, () => [{ user_id: "u1", account_status: "ACTIVE" }]],
    [/count\(\*\)::int as n from ika_password_resets/, () => [{ n: 3 }]],
  ]);
  await createAccounts({ db, config, sendEmail: async (m) => sent.push(m) }).requestPasswordReset({ email: "awa@ex.com" });
  assert.equal(sent.length, 0);
});

test("réinitialisation : jeton périmé ou déjà utilisé refusé ; sinon mot de passe changé et sessions fermées", async () => {
  const bad = createAccounts({ db: fakeDb(), config });
  await assert.rejects(bad.resetPassword({ token: "x", password: "nouveau-mdp-1" }), /plus valable/);
  await assert.rejects(bad.resetPassword({ token: "x", password: "court" }), /8 caractères/);
  const db = fakeDb([[/update ika_password_resets set used_at/, () => [{ user_id: "u1" }]]]);
  assert.deepEqual(await createAccounts({ db, config }).resetPassword({ token: "abc", password: "nouveau-mdp-1" }), { ok: true });
  assert.ok(db.calls.some((c) => /update ika_users set password_hash/.test(c.sql)));
  assert.ok(db.calls.some((c) => /delete from ika_sessions where user_id/.test(c.sql)));
});

test("lien de réinitialisation staff : refusé sur un rang égal ou supérieur, accepté sur un rang inférieur", async () => {
  const make = (actorRole, targetRole) => {
    const db = fakeDb([
      [/select \* from ika_profiles/, () => [{ user_id: "a1", staff_role: actorRole, account_status: "ACTIVE" }]],
      [/select id from ika_users where id/, () => [{ id: "t1" }]],
      [/select staff_role from ika_profiles/, () => [{ staff_role: targetRole }]],
    ]);
    return { db, acc: createAccounts({ db, config }) };
  };
  const inserted = (db) => db.calls.some((c) => /insert into ika_password_resets/.test(c.sql));
  const toSuper = make("ADMIN", "SUPERADMIN");
  await assert.rejects(toSuper.acc.staffResetLink("a1", "t1"), /rang égal ou supérieur/);
  assert.equal(inserted(toSuper.db), false);
  const toAdmin = make("ADMIN", "ADMIN");
  await assert.rejects(toAdmin.acc.staffResetLink("a1", "t1"), /rang égal ou supérieur/);
  assert.equal(inserted(toAdmin.db), false);
  const toUser = make("ADMIN", "USER");
  assert.match((await toUser.acc.staffResetLink("a1", "t1")).link, /token=/);
  assert.equal(inserted(toUser.db), true);
  const superToAdmin = make("SUPERADMIN", "ADMIN");
  assert.match((await superToAdmin.acc.staffResetLink("a1", "t1")).link, /token=/);
});

test("demande annonceur : tout le staff est notifié", async () => {
  const notes = [];
  const db = fakeDb([[/select user_id from ika_profiles where staff_role/, () => [{ user_id: "m1" }, { user_id: "a1" }, { user_id: "s1" }]]]);
  const accounts = { ensureProfile: async () => ({ account_status: "ACTIVE", full_name: "Awa" }) };
  const svc = createAdvertiserApplications({ db, accounts, notify: async (u, n) => notes.push([u, n]) });
  await svc.submit("u1", { type: "AGENCE", agencyName: "Kanu Immo" });
  assert.deepEqual(notes.map(([u]) => u), ["m1", "a1", "s1"]);
  assert.equal(notes[0][1].kind, "ADVERTISER_APPLICATION");
  assert.match(notes[0][1].title, /Kanu Immo/);
});

test("demande annonceur : une panne de notification n'annule pas la demande", async () => {
  const db = fakeDb([[/select user_id from ika_profiles where staff_role/, () => [{ user_id: "a1" }]]]);
  const svc = createAdvertiserApplications({ db, accounts: { ensureProfile: async () => ({ account_status: "ACTIVE" }) }, notify: async () => { throw new Error("panne"); } });
  assert.equal((await svc.submit("u1", { type: "PARTICULIER" })).status, "PENDING");
});

const advertiserRow = { id: "u2", name: "Moussa", full_name: "Moussa K", display_role: "Particulier", account_status: "ACTIVE" };
test("équipe : on ne s'invite pas soi-même, pas de doublon, la personne invitée est prévenue", async () => {
  const notes = [];
  const reviews = createReviews({ db: fakeDb([[/from ika_users u join ika_profiles p/, () => [advertiserRow]]]) }, {}, null, async (u, n) => notes.push([u, n]));
  await assert.rejects(reviews.sendTeamRequest("u2", "u2"), /vous-même/);
  const dup = createReviews({ db: fakeDb([[/from ika_users u join ika_profiles p/, () => [advertiserRow]], [/status in \('PENDING', 'ACCEPTED'\)/, () => [{ status: "PENDING" }]]]) }, {}, null);
  await assert.rejects(dup.sendTeamRequest("u1", "u2"), /déjà en attente/);
  const ok = await reviews.sendTeamRequest("u1", "u2", { role: "Agent" });
  assert.equal(ok.status, "PENDING");
  assert.equal(notes[0][0], "u2"); assert.equal(notes[0][1].kind, "TEAM_REQUEST");
});

test("équipe : seul l'invité accepte ; l'acceptation prévient celui qui a invité", async () => {
  const notes = [];
  const db = fakeDb([[/update ika_team_links set status = \$3/, (s, p) => (p[1] === "u2" ? [{ requester_id: "u1" }] : [])]]);
  const reviews = createReviews({ db }, {}, null, async (u, n) => notes.push([u, n]));
  await assert.rejects(reviews.respondTeamRequest("u9", "tl1", true), /introuvable/);
  assert.equal((await reviews.respondTeamRequest("u2", "tl1", true)).status, "ACCEPTED");
  assert.equal(notes[0][0], "u1");
  assert.equal((await reviews.respondTeamRequest("u2", "tl1", false)).status, "DECLINED");
});
