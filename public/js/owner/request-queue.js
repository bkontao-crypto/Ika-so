const HOUR = 60 * 60 * 1000;
const STATUS_LABEL = {
  PENDING: "En attente",
  UNDER_REVIEW: "En cours d'examen",
  ADDITIONAL_INFO_REQUIRED: "Informations demandées",
};
const TYPE_LABEL = { AGENCE: "Agence immobilière", INDIVIDUAL: "Particulier", OTHER: "Professionnel" };

function validTime(value) {
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(time) ? time : null;
}
function normalize({ key, id, title, detail, status = "PENDING", createdAt, dueAt = null, raw, lateAfterHours = 48 }, now) {
  const created = validTime(createdAt);
  const due = validTime(dueAt);
  const late = due != null ? due < now : created != null && now - created > lateAfterHours * HOUR;
  return {
    key, id: String(id ?? ""), title: String(title ?? "Demande sans titre"),
    detail: String(detail ?? ""), status, statusLabel: STATUS_LABEL[status] ?? status,
    createdAt: createdAt ?? null, ageHours: created == null ? null : Math.max(0, (now - created) / HOUR),
    late, dueAt: dueAt ?? null, raw,
  };
}

/** Convertit les quatre listes métier en une file homogène sans mélanger leurs règles de décision. */
export function normalizeRequestQueue({ advertisers = [], listings = [], featured = [], premium = [], lateAfterHours = 48 } = {}, now = Date.now()) {
  const rows = [];
  for (const r of advertisers) rows.push(normalize({
    key: "advertisers", id: r.id, title: r.full_name || r.user_name || r.user_id,
    detail: [TYPE_LABEL[r.type] ?? r.type, STATUS_LABEL[r.status] ?? r.status, r.display_role_requested].filter(Boolean).join(" · "),
    status: r.status, createdAt: r.created_at, raw: r, lateAfterHours,
  }, now));
  for (const r of listings) rows.push(normalize({
    key: "listings", id: r.id, title: r.title,
    detail: [r.transactionType, r.category, r.neighborhood, r.ownerName].filter(Boolean).join(" · "),
    status: "PENDING", createdAt: r.createdAt ?? r.created_at, raw: r, lateAfterHours,
  }, now));
  for (const r of featured) rows.push(normalize({
    key: "featured", id: r.id, title: r.title || "Demande de mise à la une",
    detail: [r.requesterName, r.neighborhood, r.message].filter(Boolean).join(" · "),
    status: r.status ?? "PENDING", createdAt: r.createdAt ?? r.created_at, raw: r, lateAfterHours,
  }, now));
  for (const r of premium) {
    if (r.status !== "PENDING") continue;
    rows.push(normalize({
      key: "premium", id: r.id, title: r.name || "Annonceur",
      detail: [r.paid ? "Paiement effectué" : `${r.months} mois demandés`, TYPE_LABEL[r.accountType] ?? r.accountType, r.phone].filter(Boolean).join(" · "),
      status: r.status, createdAt: r.createdAt, dueAt: r.reviewDueAt, raw: r, lateAfterHours,
    }, now));
  }
  return rows.sort((a, b) => (validTime(a.createdAt) ?? Number.MAX_SAFE_INTEGER) - (validTime(b.createdAt) ?? Number.MAX_SAFE_INTEGER));
}

export function filterRequestQueue(rows, filters = {}, now = Date.now()) {
  const { module = "ALL", status = "ALL", age = "ALL", priority = "ALL", search = "" } = filters;
  const q = String(search).trim().toLocaleLowerCase("fr");
  return rows.filter((r) => {
    if (module !== "ALL" && r.key !== module) return false;
    if (status !== "ALL" && status !== "LATE" && r.status !== status) return false;
    if (status === "LATE" && !r.late) return false;
    if (priority === "LATE" && !r.late) return false;
    if (priority === "NORMAL" && r.late) return false;
    if (age !== "ALL") {
      if (r.ageHours == null) return false;
      if (age === "LT24" && r.ageHours >= 24) return false;
      if (age === "D1_3" && (r.ageHours < 24 || r.ageHours >= 72)) return false;
      if (age === "GT3" && r.ageHours < 72) return false;
    }
    if (q && !`${r.title} ${r.detail} ${r.id}`.toLocaleLowerCase("fr").includes(q)) return false;
    return true;
  });
}

export function paginateRequestQueue(rows, page = 1, pageSize = 20) {
  const size = Math.max(1, Math.floor(Number(pageSize) || 20));
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(pages, Math.max(1, Math.floor(Number(page) || 1)));
  const start = (current - 1) * size;
  return { items: rows.slice(start, start + size), page: current, pageSize: size, pages, total: rows.length, from: rows.length ? start + 1 : 0, to: Math.min(start + size, rows.length) };
}
