// Frein par compte sur la connexion (A-07, A-13), en deux niveaux sur la fenêtre :
// 5 échecs depuis une même adresse (un tiers ne bloque pas le titulaire) et 30 toutes adresses confondues.
// L'essai est inscrit AVANT de vérifier le mot de passe : des demandes simultanées ne dépassent pas la limite.
// Sans PostgreSQL (tests à services simulés), le limiteur en mémoire prend le relais.
import { tooMany } from "./errors.js";
import { sha256 } from "./security.js";

export const PER_IP = 5;
export const PER_ACCOUNT = 30;

export function createLoginGuard({ db, limiter, windowMs }) {
  const persistent = typeof db?.transaction === "function";

  async function reserve(key, ip) {
    if (!persistent) {
      const ipKey = `${key}:${ip}`;
      limiter.check(ipKey, PER_IP, windowMs);
      limiter.check(key, PER_ACCOUNT, windowMs);
      return {
        failed: async () => { limiter.record(key); limiter.record(ipKey); },
        succeeded: async () => limiter.forget(ipKey),
        cancel: async () => {},
      };
    }
    const keyHash = sha256(key);
    const ipHash = sha256(String(ip ?? ""));
    const seconds = String(Math.round(windowMs / 1000));
    const id = await db.transaction(async (tx) => {
      await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`login:${keyHash}`]);
      await tx.query("delete from ika_login_failures where created_at < now() - ($1 || ' seconds')::interval", [seconds]);
      const [seen] = await tx.query(
        `select count(*)::int as total, count(*) filter (where ip_hash = $2 and not pardoned)::int as ip
         from ika_login_failures where key_hash = $1`,
        [keyHash, ipHash],
      );
      if (seen.ip >= PER_IP || seen.total >= PER_ACCOUNT) throw tooMany();
      const [row] = await tx.query("insert into ika_login_failures (key_hash, ip_hash) values ($1, $2) returning id", [keyHash, ipHash]);
      return row.id;
    });
    const cancel = () => db.query("delete from ika_login_failures where id = $1", [id]);
    return {
      failed: async () => {},
      // Connexion réussie : les essais de cette adresse sont pardonnés, mais comptent toujours dans le plafond global.
      succeeded: async () => {
        await cancel();
        await db.query("update ika_login_failures set pardoned = true where key_hash = $1 and ip_hash = $2", [keyHash, ipHash]);
      },
      cancel,
    };
  }

  return { reserve };
}
