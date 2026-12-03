// Identité de marché déclarative : indépendante des rôles de sécurité et des droits de publication.
export const ACCOUNT_KINDS = Object.freeze(["INDIVIDUAL", "PROFESSIONAL"]);
export const MARKETPLACE_ROLES = Object.freeze({
  INDIVIDUAL: Object.freeze(["BUYER", "TENANT", "OWNER"]),
  PROFESSIONAL: Object.freeze(["AGENCY", "AGENT", "BROKER"]),
});
export const MARKETPLACE_ROLE_LABELS = Object.freeze({
  BUYER: "Acheteur",
  TENANT: "Locataire",
  OWNER: "Propriétaire",
  AGENCY: "Agence immobilière",
  AGENT: "Agent immobilier",
  BROKER: "Démarcheur mandaté",
});

export function normalizeAccountIdentity(kind, role) {
  const accountKind = ACCOUNT_KINDS.includes(kind) ? kind : "INDIVIDUAL";
  const allowed = MARKETPLACE_ROLES[accountKind];
  const marketplaceRole = allowed.includes(role) ? role : (accountKind === "PROFESSIONAL" ? "AGENT" : "BUYER");
  return { accountKind, marketplaceRole };
}
