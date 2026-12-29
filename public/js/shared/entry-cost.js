// Coût d'entrée d'une location : loyers d'avance + caution + commission, tels que déclarés par l'annonceur.
export function entryCost({ transactionType, price, depositMonths, advanceMonths, agencyFee }) {
  if (transactionType !== "Location" || (depositMonths == null && advanceMonths == null && agencyFee == null)) return null;
  const lines = [];
  if (advanceMonths != null) lines.push({ label: `Avance (${advanceMonths} mois)`, amount: advanceMonths * price });
  if (depositMonths != null) lines.push({ label: `Caution (${depositMonths} mois)`, amount: depositMonths * price });
  if (agencyFee != null) lines.push({ label: "Commission", amount: agencyFee });
  const missing = [advanceMonths == null && "avance", depositMonths == null && "caution", agencyFee == null && "commission"].filter(Boolean);
  return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0), missing };
}
