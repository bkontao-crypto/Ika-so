// Message vocal : format et contenu réel vérifiés avant toute écriture, sans faire confiance au type déclaré.
export const VOICE_MAX_BYTES = 1024 * 1024;
export const VOICE_MAX_SECONDS = 120;

const SIGNATURES = {
  "audio/webm": (b) => b.length > 4 && b.readUInt32BE(0) === 0x1a45dfa3,
  "audio/ogg": (b) => b.toString("ascii", 0, 4) === "OggS",
  "audio/mp4": (b) => b.toString("ascii", 4, 8) === "ftyp",
};

/** `{ dataUrl, duration }` → `{ mimeType, content, duration }`. Lève une Error lisible sinon. */
export function parseVoice(voice) {
  const match = /^data:(audio\/[a-z0-9]+)(?:;codecs=[a-z0-9.,"-]+)?;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(String(voice?.dataUrl ?? ""));
  const mimeType = match?.[1].toLowerCase();
  if (!match || !SIGNATURES[mimeType]) throw new Error("Message vocal illisible. Recommencez l'enregistrement.");
  const content = Buffer.from(match[2], "base64");
  if (!content.length || content.length > VOICE_MAX_BYTES) throw new Error("Message vocal trop long (2 minutes au plus).");
  if (!SIGNATURES[mimeType](content)) throw new Error("Le contenu ne correspond pas à un enregistrement audio.");
  const duration = Math.round(Number(voice.duration));
  if (!Number.isFinite(duration) || duration < 1 || duration > VOICE_MAX_SECONDS) throw new Error("Durée du message vocal invalide (1 à 120 secondes).");
  return { mimeType, content, duration };
}

/** Plage demandée par le lecteur audio (Safari l'exige). Renvoie null si l'en-tête est absent ou inexploitable. */
export function byteRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header ?? ""));
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}
