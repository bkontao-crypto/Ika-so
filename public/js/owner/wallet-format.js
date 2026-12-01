// Portefeuilles de suivi (Owner Center et espace de l'apporteur) : libellés et formats. Fonctions pures, sans DOM : testables sous Node.
// Un portefeuille n'est NI un compte bancaire NI de la monnaie électronique. Jamais de somme entre devises, ni entre écritures d'essai et réelles.
import { TYPE_LABEL, money } from "./journal-format.js";

export const WALLET_LABEL = "Solde disponible à réclamer";
export const WALLET_NOTE_STAFF = "Suivi des commissions : ce solde n'est ni un compte bancaire ni de la monnaie électronique. Les retraits se gèrent dans la rubrique « Retraits » et restent fermés tant que le Superadmin ne les ouvre pas.";
export const PARTNER_STATUS_LABEL = Object.freeze({ PENDING: "Inscription en cours d'examen", ACTIVE: "Actif", SUSPENDED: "Suspendu", REJECTED: "Refusé" });

/** Une ligne par devise (et par nature, essai ou réel) pour un champ donné : jamais deux devises dans un même montant. Aucune ligne : liste vide. */
export function amountLines(rows, field) {
  return (rows ?? []).map((r) => ({ currency: r.currency, test: r.test === true, text: money(r[field], r.currency) }));
}

/** Nature d'une écriture de l'historique du solde, en français. Une commission négative est une reprise (écriture liée), jamais une modification. */
export function historyLabel(entry) {
  if (entry.type === "PAYOUT") return "Versement";
  if (entry.type === "PARTNER_COMMISSION") return entry.amount < 0 ? "Commission reprise" : "Commission au solde";
  return TYPE_LABEL[entry.type] ?? entry.type;
}
