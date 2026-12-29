// TASK-015 : parcours PostgreSQL/Express des dossiers LOCATION / VENTE.
// Vérifie les droits, confirmations, justificatifs privés, historique et absence absolue d'écriture de commission.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("TASK-015 : création, confirmations, preuve privée, validation staff et commission bloquée", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_transactions_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai-transactions" });
    const objects = new Map();
    const fileStorage = {
      async upload({ bucket, folder, buffer, mimeType }) {
        const objectKey = `${folder}/test-proof.pdf`;
        objects.set(`${bucket}/${objectKey}`, Buffer.from(buffer));
        return { bucket, objectKey, mimeType, fileSize: buffer.length };
      },
      async download({ bucket, objectKey }) {
        const buffer = objects.get(`${bucket}/${objectKey}`);
        if (!buffer) throw new Error("Objet introuvable");
        return { buffer: Buffer.from(buffer), mimeType: "application/pdf" };
      },
      async remove({ bucket, objectKey }) { objects.delete(`${bucket}/${objectKey}`); return true; },
    };
    const services = createServices({ db, config, sendSms: async () => ({}), fileStorage });
    const app = createApp({ services, config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (cookie, path, method = "GET", body) => {
      const response = await fetch(base + path, {
        method,
        headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) },
        body: body && JSON.stringify(body),
      });
      const type = response.headers.get("content-type") ?? "";
      return { status: response.status, body: type.includes("json") ? await response.json() : await response.text(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
    };
    const register = async (who) => {
      const response = await call("", "/auth/register", "POST", {
        name: `Essai ${who}`, email: `${who}@task015.test`, password: "MotDePasse-Test-1",
        acceptTerms: true, dataConsent: "essential",
      });
      assert.equal(response.status, 201, JSON.stringify(response.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@task015.test`]);
      return { id: row.id, cookie: response.cookie };
    };
    const staff = await register("staff"); // premier compte : SUPERADMIN
    const owner = await register("owner");
    const counterparty = await register("counterparty");
    const outsider = await register("outsider");
    const listingId = "listing-task015-001";
    await db.query(
      `insert into ika_listings
        (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label,
         description, image_url, owner_name, owner_phone, owner_role, status)
       values ($1,$2,'Appartement test','Appartement','Location',100000,'Hamdallaye','80 m²',
         'Annonce de test','/media/test.jpg','Propriétaire test','70000000','Propriétaire direct','PUBLISHED')`,
      [listingId, owner.id],
    );
    const journalBefore = (await db.query("select count(*)::int as n from ika_financial_entries"))[0].n;

    // Refus des opérations staff pour un compte ordinaire et refus d'utiliser l'annonce d'un tiers.
    assert.equal((await call(owner.cookie, "/staff/transactions")).status, 403);
    assert.equal((await call(owner.cookie, "/staff/transactions/00000000-0000-4000-8000-000000000001/status", "POST", { status: "UNDER_REVIEW" })).status, 403);
    assert.equal((await call(outsider.cookie, "/me/transactions", "POST", {
      type: "LOCATION", listingId, counterpartyId: counterparty.id, declaredAmount: 100000, currency: "XOF",
    })).status, 403);

    const wrongType = await call(owner.cookie, "/me/transactions", "POST", {
      type: "VENTE", listingId, counterpartyId: counterparty.id, declaredAmount: 100000, currency: "XOF",
    });
    assert.equal(wrongType.status, 400);
    const invalidAmount = await call(owner.cookie, "/me/transactions", "POST", {
      type: "LOCATION", listingId, counterpartyId: counterparty.id, declaredAmount: 0, currency: "XOF",
    });
    assert.equal(invalidAmount.status, 400);

    // Deux créations simultanées sur la même annonce ne doivent produire qu'un seul dossier.
    const createInput = {
      type: "LOCATION", listingId, counterpartyId: counterparty.id, declaredAmount: 100000, currency: "XOF",
    };
    const [firstAttempt, secondAttempt] = await Promise.all([
      call(owner.cookie, "/me/transactions", "POST", createInput),
      call(owner.cookie, "/me/transactions", "POST", createInput),
    ]);
    const created = [firstAttempt, secondAttempt].find((response) => response.status === 201);
    const duplicate = [firstAttempt, secondAttempt].find((response) => response.status === 409);
    assert.ok(created, JSON.stringify([firstAttempt, secondAttempt]));
    assert.ok(duplicate, JSON.stringify([firstAttempt, secondAttempt]));
    const id = created.body.id;
    assert.equal(created.body.status, "DECLARED");
    assert.equal((await db.query("select count(*)::int as n from ika_transactions where listing_id = $1", [listingId]))[0].n, 1);

    // Le bouton « Ouvrir le dossier » utilise cette lecture détaillée :
    // les deux participants doivent pouvoir ouvrir le même dossier.
    const ownerOpened = await call(owner.cookie, `/me/transactions/${id}`);
    assert.equal(ownerOpened.status, 200, JSON.stringify(ownerOpened.body));
    assert.equal(ownerOpened.body.id, id);
    const counterpartyOpened = await call(counterparty.cookie, `/me/transactions/${id}`);
    assert.equal(counterpartyOpened.status, 200, JSON.stringify(counterpartyOpened.body));
    assert.equal(counterpartyOpened.body.id, id);
    assert.equal(created.body.commission.rate, null);
    assert.equal(created.body.commission.amount, null);
    assert.equal(created.body.commission.due, false);
    assert.equal(created.body.commission.payable, false);

    assert.equal((await call(outsider.cookie, `/me/transactions/${id}`)).status, 404);
    const deniedOwner = await call(outsider.cookie, `/me/transactions/${id}/confirm`, "POST", {});
    assert.equal(deniedOwner.status, 404);

    const underReview = await call(staff.cookie, `/staff/transactions/${id}/status`, "POST", { status: "UNDER_REVIEW" });
    assert.equal(underReview.status, 200, JSON.stringify(underReview.body));
    const premature = await call(staff.cookie, `/staff/transactions/${id}/status`, "POST", { status: "VALIDATED", contractReference: "BAIL-TEST-001" });
    assert.equal(premature.status, 400);

    assert.equal((await call(owner.cookie, `/me/transactions/${id}/confirm`, "POST", {})).status, 200);
    const repeatedOwnerConfirmation = await call(owner.cookie, `/me/transactions/${id}/confirm`, "POST", {});
    assert.equal(repeatedOwnerConfirmation.status, 200);
    const afterOwnerConfirmation = await call(owner.cookie, `/me/transactions/${id}`);
    assert.equal(afterOwnerConfirmation.body.history.filter((event) => event.note === "Confirmation du propriétaire / vendeur").length, 1);
    assert.equal((await call(counterparty.cookie, `/me/transactions/${id}/confirm`, "POST", {})).status, 200);
    const afterBothConfirmations = await call(counterparty.cookie, `/me/transactions/${id}`);
    assert.equal(afterBothConfirmations.body.history.filter((event) => /Confirmation du/.test(event.note)).length, 2);
    const rejectedProof = await call(counterparty.cookie, `/me/transactions/${id}/proofs`, "POST", {
      kind: "CONTRACT", originalName: "note.txt", dataUrl: "data:text/plain;base64,SGVsbG8=",
    });
    assert.equal(rejectedProof.status, 400);
    const proof = await call(counterparty.cookie, `/me/transactions/${id}/proofs`, "POST", {
      kind: "CONTRACT", originalName: "contrat.pdf", dataUrl: "data:application/pdf;base64,JVBERi0xLjQK",
    });
    assert.equal(proof.status, 201, JSON.stringify(proof.body));
    const storedProof = (await db.query("select storage_key, file_size, octet_length(content) as content_bytes from stored_files where id = $1", [proof.body.id]))[0];
    assert.match(storedProof.storage_key, /^supabase:private-documents\/transactions\//);
    assert.equal(storedProof.content_bytes, 0);
    assert.ok(storedProof.file_size > 0);
    assert.equal(objects.size, 1);
    const privateFile = await fetch(base + `/me/transactions/${id}/proofs/${proof.body.id}`, { headers: { cookie: counterparty.cookie } });
    assert.equal(privateFile.status, 200);
    assert.match(privateFile.headers.get("content-type"), /application\/pdf/);
    const leakedFile = await fetch(base + `/me/transactions/${id}/proofs/${proof.body.id}`, { headers: { cookie: outsider.cookie } });
    assert.equal(leakedFile.status, 404);

    const validated = await call(staff.cookie, `/staff/transactions/${id}/status`, "POST", {
      status: "VALIDATED", contractReference: "BAIL-TEST-001", note: "Pièces contrôlées",
    });
    assert.equal(validated.status, 200, JSON.stringify(validated.body));
    assert.equal(validated.body.status, "VALIDATED");
    assert.equal(validated.body.history.length, 5);
    assert.deepEqual(validated.body.history.map((event) => event.note), [
      "Dossier créé",
      "",
      "Confirmation du propriétaire / vendeur",
      "Confirmation du locataire / acheteur",
      "Pièces contrôlées",
    ]);
    assert.equal(validated.body.commission.status, "PENDING");
    assert.equal(validated.body.commission.amount, null);
    assert.equal(validated.body.commission.due, false);
    assert.equal(validated.body.commission.payable, false);
    const persisted = (await db.query("select commission_rate, commission_amount, commission_due, commission_payable from ika_transactions where id = $1", [id]))[0];
    assert.equal(persisted.commission_rate, null);
    assert.equal(persisted.commission_amount, null);
    assert.equal(persisted.commission_due, false);
    assert.equal(persisted.commission_payable, false);
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries"))[0].n, journalBefore);

    // Le serveur doit aussi bloquer les actions, même si un client contourne l'interface.
    assert.equal((await call(owner.cookie, `/me/transactions/${id}/confirm`, "POST", {})).status, 400);
    const lateProof = await call(owner.cookie, `/me/transactions/${id}/proofs`, "POST", {
      kind: "CONTRACT", originalName: "apres-validation.pdf", dataUrl: "data:application/pdf;base64,JVBERi0xLjQK",
    });
    assert.equal(lateProof.status, 400);

    const staffQueue = await call(staff.cookie, "/staff/transactions");
    assert.equal(staffQueue.status, 200);
    assert.equal(staffQueue.body.length, 1);
  } finally {
    server?.closeAllConnections?.();
    server?.close();
    await db.close();
    // pool.end() rend la main avant la fermeture effective des sockets : un DROP ... WITH (FORCE) immédiat
    // coupe une connexion encore ouverte, dont l'erreur remonte sans gestionnaire (échec intermittent).
    // On attend donc la fermeture réelle (DROP simple) et on ne force qu'en dernier recours.
    for (let attempt = 0; ; attempt += 1) {
      const force = attempt >= 50 ? " with (force)" : "";
      try { await admin.query(`drop database if exists ${name}${force}`); break; }
      catch (error) { if (attempt >= 55) throw error; await new Promise((resolve) => setTimeout(resolve, 100)); }
    }
    await admin.close();
  }
});
