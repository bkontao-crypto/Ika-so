// Gardes explicites pour la ligne de route (correction F-2 de l'audit).
//
// Les routeurs appelaient jusqu'ici `requireUser(req)` dans le corps du handler, via un
// helper local (`me`, `user`, `gate`…). La protection était donc réelle mais invisible sur
// la déclaration `router.post(...)`, ce qui trompait la lecture et les outils d'analyse
// statique (182 routes signalées « sans garde »).
//
// `requireAuth` place la vérification de session sur la ligne de route. Elle ne remplace
// pas les helpers internes : ceux-ci continuent de résoudre l'identifiant et d'appliquer
// leur limite de débit. `requireUser` est sans effet de bord — il lève `unauthorized()`
// si `req.user` est absent et renvoie l'identifiant sinon — donc l'appeler deux fois ne
// change rien au comportement, et une requête non authentifiée est désormais refusée
// avant d'entrer dans le handler plutôt qu'à sa première instruction.
export function requireAuth(requireUser) {
  return (req, _res, next) => {
    try {
      requireUser(req);
      next();
    } catch (error) {
      next(error);
    }
  };
}
