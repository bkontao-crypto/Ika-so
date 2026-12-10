// Coalescence des lectures Owner : partage uniquement des requêtes GET encore en cours.
// Aucun résultat n'est conservé après résolution ; toute écriture invalide les requêtes partageables.
const pending = new Map();
let generation = 0;
let currentScope = "anonymous";

export function coalesceRead(key, load) {
  const scopedKey = `${generation}:${currentScope}:${String(key)}`;
  const existing = pending.get(scopedKey);
  if (existing) return existing;
  const requestGeneration = generation;
  const request = Promise.resolve().then(load).then((value) => {
    if (requestGeneration !== generation) {
      const stale = new Error("Lecture invalidée après un changement de session ou une écriture.");
      stale.stale = true;
      throw stale;
    }
    return value;
  });
  pending.set(scopedKey, request);
  request.then(
    () => { if (pending.get(scopedKey) === request) pending.delete(scopedKey); },
    () => { if (pending.get(scopedKey) === request) pending.delete(scopedKey); },
  );
  return request;
}

export function invalidateReads() {
  generation += 1;
  pending.clear();
}

export function setReadScope(scope) {
  const next = String(scope ?? "anonymous");
  if (next === currentScope) return;
  currentScope = next;
  invalidateReads();
}
