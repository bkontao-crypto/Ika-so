import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseStoredDataUrl, STORED_FILE_MAX_BYTES } from "../server/lib/file-storage.js";

const dataUrl = (mime, bytes) => `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;

test("stockage messagerie : accepte les signatures réelles des images et PDF existants", () => {
  assert.equal(parseStoredDataUrl(dataUrl("image/jpeg", [0xff, 0xd8, 0xff, 0x00])).mimeType, "image/jpeg");
  assert.equal(parseStoredDataUrl(dataUrl("image/png", [137,80,78,71,13,10,26,10])).mimeType, "image/png");
  assert.equal(parseStoredDataUrl(dataUrl("image/webp", [...Buffer.from("RIFF"),0,0,0,0,...Buffer.from("WEBP")])).mimeType, "image/webp");
  assert.equal(parseStoredDataUrl(dataUrl("application/pdf", "%PDF-1.7")).mimeType, "application/pdf");
});

test("stockage messagerie : accepte les signatures audio autorisées", () => {
  assert.equal(parseStoredDataUrl(dataUrl("audio/mpeg", "ID3\u0004\u0000\u0000"), { chatAttachments: true }).mimeType, "audio/mpeg");
  assert.equal(parseStoredDataUrl(dataUrl("audio/ogg", "OggS\u0000\u0002"), { chatAttachments: true }).mimeType, "audio/ogg");
  assert.equal(parseStoredDataUrl(dataUrl("audio/webm", [0x1a,0x45,0xdf,0xa3,0x00]), { chatAttachments: true }).mimeType, "audio/webm");
  assert.equal(parseStoredDataUrl(dataUrl("audio/mp4", [0,0,0,24,...Buffer.from("ftyp"),0,0,0,0]), { chatAttachments: true }).mimeType, "audio/mp4");
});

test("stockage documentaire standard : l'audio reste refusé hors messagerie", () => {
  assert.throws(() => parseStoredDataUrl(dataUrl("audio/ogg", "OggS\\u0000\\u0002")), /Format refusé/);
});

test("stockage messagerie : refuse un faux MIME et les types exécutables", () => {
  assert.throws(() => parseStoredDataUrl(dataUrl("image/png", "not a png")), /format déclaré/);
  assert.throws(() => parseStoredDataUrl(dataUrl("text/html", "<script>alert(1)</script>")), /Format refusé/);
  assert.throws(() => parseStoredDataUrl(dataUrl("audio/webm", "not webm"), { chatAttachments: true }), /format déclaré/);
});

test("stockage messagerie : conserve le plafond absolu de 2 Mo", () => {
  const tooLarge = Buffer.alloc(STORED_FILE_MAX_BYTES + 1, 1);
  tooLarge.set([0x1a,0x45,0xdf,0xa3], 0);
  assert.throws(() => parseStoredDataUrl(dataUrl("audio/webm", tooLarge), { chatAttachments: true }), /2 Mo/);
});

test("TASK-031 : le rollback refuse de supprimer les métadonnées ou des fichiers utilisateur", () => {
  const rollback = readFileSync(new URL("../scripts/rollback/134_chat_attachments_down.sql", import.meta.url), "utf8");
  assert.match(rollback, /exists \(select 1 from ika_message_attachments\)/);
  assert.match(rollback, /stored_files where mime_type like 'audio\/%'/);
  assert.match(rollback, /raise exception 'Retour arrière refusé/);
  assert.doesNotMatch(rollback, /delete from stored_files/i);
});
