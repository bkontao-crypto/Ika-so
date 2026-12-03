// Récupération de mot de passe — habillage IKA SÔ, routes et protections serveur inchangées.
import { api, fail, h, mount, toast } from "/js/dom.js";
import { S, app } from "/js/core/state.js";
import { currentRoute, go } from "/js/core/router.js";
import { brand } from "../core/brand.js";
import { icon } from "/js/icons.js";
import { authLogoTile, syncAuthLogo } from "/js/components/auth-brand.js";

const field = (label, name, attrs = {}) => h("label", { class: "ika-auth-field" },
  h("span", null, label), h("input", { class: "ika-auth-input", name, ...attrs }));
const password = (label, name) => {
  const control = h("input", { class: "ika-auth-input", name, type: "password", autocomplete: "new-password", required: true, minlength: "8" });
  const toggle = h("button", { type: "button", class: "ika-auth-password-toggle", onClick: () => {
    const show = control.type === "password";
    control.type = show ? "text" : "password";
    toggle.textContent = show ? "Masquer" : "Afficher";
  } }, "Afficher");
  return h("label", { class: "ika-auth-field" }, h("span", null, label), h("span", { class: "ika-auth-password-wrap" }, control, toggle));
};

const themeToggle = () => {
  const rootEl = document.documentElement;
  const nextTheme = rootEl.dataset.theme === "dark" ? "light" : "dark";
  rootEl.dataset.theme = nextTheme;
  rootEl.style.colorScheme = nextTheme;
  try { localStorage.setItem("ika_theme", nextTheme); } catch { /* stockage indisponible */ }
};

export async function passwordResetPage() {
  if (S.user) return go("/profil");
  const token = currentRoute().params.get("token") || "";
  const root = h("div", { class: "ika-auth-page" });
  const shell = (card) => {
    mount(app, root);
    mount(root,
      h("header", { class: "ika-auth-topbar" },
        h("a", { href: "#/", class: "ika-auth-brand" },
          authLogoTile(),
          h("span", { class: "ika-auth-brand-text" }, h("strong", null, brand()), h("small", null, "L'IMMOBILIER SIMPLEMENT"))),
        h("div", { class: "ika-auth-top-actions" },
          h("a", { class: "ika-auth-home-link", href: "#/connexion" }, icon("arrow-left"), h("span", null, "Retour à la connexion")),
          h("button", { class: "ika-auth-icon-btn ika-auth-theme", type: "button", title: "Changer de thème (sombre / clair)", "aria-label": "Basculer entre le thème sombre et le thème clair", onClick: themeToggle },
            icon("sun", "ika-auth-sun"), icon("moon", "ika-auth-moon")),
          h("span", { class: "ika-auth-language" }, "FR"))),
      h("main", { class: "ika-auth-layout" },
        h("section", { class: "ika-auth-hero" },
          h("div", { class: "ika-auth-trust-pill" }, h("i", null), "Sécurité du compte"),
          h("h1", null, "Retrouvez l'accès à votre compte ", h("span", null, "en toute sécurité.")),
          h("p", { class: "ika-auth-hero-intro" }, "La récupération est protégée par un lien à usage unique. Vous pouvez utiliser votre e-mail ou votre téléphone déjà vérifié par SMS."),
          h("div", { class: "ika-auth-features" },
            h("div", { class: "ika-auth-feature" }, h("span", { class: "ika-auth-feature-icon" }, icon("mail")), h("div", null, h("h3", null, "E-mail ou téléphone vérifié"), h("p", null, "Le serveur choisit un canal de récupération disponible sans révéler si le compte existe."))),
            h("div", { class: "ika-auth-feature" }, h("span", { class: "ika-auth-feature-icon is-gold" }, icon("shield-check")), h("div", null, h("h3", null, "Lien temporaire et sécurisé"), h("p", null, "Le lien est à usage unique et expire après 30 minutes."))))),
        h("section", { class: "ika-auth-card-wrap" }, card)));
  };
  token ? resetForm(token, shell) : requestForm(shell);
  syncAuthLogo(root);
}

function requestForm(shell) {
  let sent = false;
  const draw = () => {
    const card = h("div", { class: "ika-auth-card" },
      h("div", { class: "ika-auth-card-heading" }, h("div", null,
        h("h2", null, "Mot de passe oublié"),
        h("p", null, "Indiquez une coordonnée liée à votre compte.")),
        h("span", { class: "ika-auth-lock" }, icon("lock"))));
    if (sent) {
      card.append(h("p", { class: "ika-auth-alert", role: "status" }, "Si un compte correspond à cet identifiant, un lien de réinitialisation a été envoyé si une méthode de contact vérifiée est disponible. Le lien expire après 30 minutes."),
        h("p", { class: "ika-auth-footnote" }, "Si vous ne recevez rien, vérifiez vos coordonnées ou contactez l'équipe " + brand() + "."));
    } else {
      const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
        event.preventDefault();
        const identifier = String(new FormData(form).get("identifier") ?? "").trim();
        try {
          await api("/auth/forgot", { method: "POST", body: { identifier } });
          sent = true; draw();
        } catch (error) { fail(error); }
      } },
        field("E-mail ou téléphone déjà vérifié par SMS", "identifier", { type: "text", autocomplete: "username", placeholder: "Adresse e-mail ou +223 70 00 00 00", required: true }),
        h("button", { class: "ika-auth-submit", type: "submit" }, "Envoyer le lien de récupération"));
      card.append(form);
    }
    card.append(h("p", { class: "ika-auth-footnote" }, h("a", { href: "#/connexion", class: "ika-auth-form-meta" }, "← Retour à la connexion")));
    shell(card);
  };
  draw();
}

function resetForm(token, shell) {
  const card = h("div", { class: "ika-auth-card" },
    h("div", { class: "ika-auth-card-heading" }, h("div", null,
      h("h2", null, "Nouveau mot de passe"),
      h("p", null, "Choisissez un nouveau mot de passe sécurisé.")),
      h("span", { class: "ika-auth-lock" }, icon("check"))));
  const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const pass = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    if (pass !== confirm) return fail(new Error("Les deux mots de passe ne sont pas identiques."));
    try {
      await api("/auth/reset", { method: "POST", body: { token, password: pass } });
      toast("Mot de passe modifié. Connectez-vous avec le nouveau.");
      go("/connexion");
    } catch (error) { fail(error); }
  } },
    password("Nouveau mot de passe (8 caractères minimum)", "password"),
    password("Confirmer le mot de passe", "confirm"),
    h("button", { class: "ika-auth-submit", type: "submit" }, "Enregistrer le mot de passe"));
  card.append(form, h("p", { class: "ika-auth-footnote" }, "Pour votre sécurité, vous serez déconnecté de tous vos appareils."));
  shell(card);
}
