// Section « Autres réglages du compte » : boutons d'accès et bloc « Compte & permissions ».
// Aucune donnée ici : la page fournit les valeurs réelles (rien n'est inventé) ; tout texte passe par le DOM (pas d'HTML injecté).
import { h } from "/js/dom.js";

const CSS = "/css/profil-onglets.css";
function loadCss() {
  if (!document.querySelector(`link[href="${CSS}"]`)) document.head.append(h("link", { rel: "stylesheet", href: CSS }));
}

const TEAM_LABEL = { SUPERADMIN: "Superadmin", ADMIN: "Administrateur", MODERATOR: "Modérateur" };

/**
 * Boutons d'accès du compte (Owner Control Center, Centre Premium…) : même gabarit pour tous, jamais de menu « ••• ».
 * @param {{ label?: string, items: ({ label: string, href: string, badge?: number } | null)[] }} options
 * @returns {HTMLElement | null}
 */
export function accessBar({ label = "Accès du compte", items }) {
  loadCss();
  const list = items.filter(Boolean);
  if (!list.length) return null;
  return h("nav", { class: "acc-access", "aria-label": label },
    list.map((x) => h("a", { class: "acc-btn", href: x.href },
      h("span", { class: "acc-btn-label" }, x.label),
      x.badge ? h("span", { class: "acc-badge", "aria-label": `${x.badge} en attente` }, String(x.badge)) : null,
      h("span", { class: "acc-btn-arrow", "aria-hidden": "true" }, "›"))));
}

/**
 * Trois lignes étiquetées : État (couleur selon l'état réel), Équipe, Compte.
 * @param {{ accountStatus?: string, statusLabel?: string, staffRole?: string, premium?: boolean, premiumUntil?: string | number | null }} state
 * @returns {HTMLElement}
 */
export function statusRows({ accountStatus, statusLabel, staffRole, premium, premiumUntil }) {
  loadCss();
  const key = String(accountStatus || "").toLowerCase();
  const isStaff = Boolean(staffRole) && staffRole !== "USER";
  const team = isStaff ? (TEAM_LABEL[staffRole] ?? staffRole) : "Annonceur standard";
  const row = (name, value) => h("div", { class: "acc-row" }, h("dt", null, name), h("dd", null, value));
  const until = premium && premiumUntil ? ` jusqu'au ${new Date(premiumUntil).toLocaleDateString("fr-FR")}` : "";
  return h("dl", { class: "acc-rows" },
    row("État", h("span", { class: `acc-state acc-state-${key}` }, h("span", { class: `acc-dot acc-dot-${key}`, "aria-hidden": "true" }), statusLabel ?? "—")),
    row(isStaff ? "Équipe" : "Rôle", h("span", { class: `acc-chip${isStaff ? " acc-chip-team" : ""}` }, team)),
    row("Compte", premium ? h("span", { class: "acc-chip acc-chip-gold" }, `Premium actif${until}`) : h("span", { class: "acc-chip acc-chip-off" }, "Premium non actif")));
}
