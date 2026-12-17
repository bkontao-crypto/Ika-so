import test from "node:test";
import assert from "node:assert/strict";
import { readPublicImage } from "../server/lib/file-storage.js";

const FILE_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function setup(result = [{ mime_type: "image/png", content: Buffer.from("logo"), is_public: true }]) {
  const calls = [];
  const db = {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      return result;
    },
  };
  return db;
}

test("un logo de partenaire actif est une référence média publique", async () => {
  const db = setup();
  const image = await readPublicImage(db, FILE_ID);
  assert.equal(image.is_public, true);
  assert.equal(db.calls.length, 1);
  assert.deepEqual(db.calls[0].params, [FILE_ID, null, `/api/media/${FILE_ID}`, false]);

  const sql = db.calls[0].sql;
  const publicClause = sql.slice(sql.indexOf("("), sql.indexOf(") as is_public"));
  assert.match(publicClause, /ika_partners pt where pt\.logo_url = \$3 and pt\.status = 'ACTIVE'/);
});

test("un logo masqué reste privé mais demeure accessible au personnel", async () => {
  const db = setup([{ mime_type: "image/png", content: Buffer.from("logo"), is_public: false }]);
  const image = await readPublicImage(db, FILE_ID, "moderator");
  assert.equal(image.is_public, false);
  const sql = db.calls[0].sql;
  assert.match(sql, /select 1 from ika_partners pt[\s\S]*?pt\.status = 'ACTIVE' or exists \([\s\S]*?pt\.status = 'ACTIVE'/);
  assert.match(sql, /where s\.user_id = \$2 and s\.staff_role in \('MODERATOR','ADMIN','SUPERADMIN'\)/);
});

test("un identifiant média invalide ne déclenche aucune requête", async () => {
  const db = setup();
  assert.equal(await readPublicImage(db, "not-a-uuid"), null);
  assert.equal(db.calls.length, 0);
});
