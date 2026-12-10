/** Erreur prévue : son message est montré à l'utilisateur, son statut devient le code HTTP.
 *  `code` est un identifiant machine stable (ex. MODULE_NOT_DELEGATED, PERMISSION_REQUIRED)
 *  que le client peut traduire en message distinct sans dépendre du texte français. */
export class AppError extends Error {
  constructor(status, message, code = null) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message, code = null) => new AppError(400, message, code);
export const unauthorized = (message = "Connectez-vous pour continuer.", code = null) => new AppError(401, message, code);
export const forbidden = (message = "Action non autorisée.", code = null) => new AppError(403, message, code);
export const notFound = (message = "Introuvable.") => new AppError(404, message);
export const conflict = (message) => new AppError(409, message);
export const tooMany = (message = "Trop de demandes. Réessayez dans quelques minutes.") =>
  new AppError(429, message);

/**
 * Les règles métier de rules.js lèvent des Error simples (messages en français).
 * On les convertit en 400 ; toute autre erreur reste une erreur serveur.
 */
export function asBadRequest(fn) {
  try {
    return fn();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw badRequest(error instanceof Error ? error.message : "Demande invalide.");
  }
}
