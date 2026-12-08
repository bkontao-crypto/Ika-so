// Application installée (PWA) : la page Google s'ouvre à part et l'écran resté derrière garde l'état « déconnecté ».
// Au retour au premier plan, on redemande la session au serveur ; sans session, rien ne change.
export function createSessionReturn({ S, api, refreshSession, currentRoute, go, rerender }) {
  let busy = false;
  return async function checkSessionOnReturn() {
    if (S.user || busy) return;
    busy = true;
    const { path, params } = currentRoute(); // lu avant toute redirection faite par un autre écouteur
    const raw = params.get("next") || "/";
    const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
    try {
      await refreshSession();
      if (S.user) {
        if (path === "/connexion") go(next); else rerender();
      } else if (path === "/connexion" && (await api("/mfa/pending")).pending) {
        go(`/verification?next=${encodeURIComponent(next)}`);
      }
    } catch { /* hors connexion : nouvel essai au prochain retour */ }
    finally { busy = false; }
  };
}
