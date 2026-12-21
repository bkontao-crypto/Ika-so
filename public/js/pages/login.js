import { api, fail, h, mount, toast } from "/js/dom.js";
import { S, app, refreshSession } from "/js/core/state.js";
import { brand, brandUpper } from "/js/core/brand.js";
import { currentRoute, go } from "/js/core/router.js";
import { askDataConsent } from "/js/components/data-consent.js";
import { acceptAllIfNoChoice, readConsent, saveConsent } from "/js/core/consent.js";
import { trackConversion } from "/js/core/marketing.js";
import { clearReferral, pendingReferral } from "/js/core/referral-link.js";
import { icon } from "/js/icons.js";
import { authLogoTile, syncAuthLogo } from "/js/components/auth-brand.js";
import { languageButton, languageMenu } from "/js/components/language-selector.js";

const GOOGLE_NOTES = {
  indisponible: "La connexion avec Google n'est pas disponible pour le moment.",
  conditions: "Acceptez les conditions et les données indispensables pour continuer avec Google.",
  refus: "Connexion Google annulée.",
  etat: "La connexion Google a expiré. Réessayez.",
  "compte-existant": "Ce compte se connecte avec son mot de passe. Connectez-vous ainsi, puis liez Google depuis « Mon profil ».",
  bloque: "Ce compte est bloqué.",
  echec: "La connexion Google a échoué. Réessayez ou utilisez votre mot de passe.",
  "ticket-expire": "Ce lien de connexion a expiré. Recommencez depuis l'application.",
};

const SVG_NS = "http://www.w3.org/2000/svg";
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  el.append(...kids);
  return el;
};
const googleLogo = () => svg("svg", { width: 20, height: 20, viewBox: "0 0 24 24", "aria-hidden": "true" },
  svg("path", { d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z", fill: "#4285F4" }),
  svg("path", { d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z", fill: "#34A853" }),
  svg("path", { d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z", fill: "#FBBC05" }),
  svg("path", { d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z", fill: "#EA4335" }));
const maliFlag = () => svg("svg", { width: 21, height: 15, viewBox: "0 0 21 15", class: "ika-auth-flag", "aria-hidden": "true" },
  svg("rect", { width: 7, height: 15, fill: "#14B53A" }),
  svg("rect", { x: 7, width: 7, height: 15, fill: "#FCD116" }),
  svg("rect", { x: 14, width: 7, height: 15, fill: "#CE1126" }));

// Nom de marque en deux temps : le premier mot, puis le reste en doré (« IKA » + « SÔ »).
const brandWords = () => {
  const [first, ...rest] = brandUpper().split(" ");
  return [first, rest.length ? h("span", null, ` ${rest.join(" ")}`) : null];
};
const identifierKind = (value) => {
  const text = String(value ?? "").trim();
  if (text && !text.startsWith("@") && /.@.+\..+/.test(text)) return "E-mail";
  if (/^\+?[\d\s.-]{6,}$/.test(text)) return "Téléphone";
  return "Identifiant @";
};
// Numéros maliens : 8 chiffres, indicatif +223 affiché à part. Un collage « +223 70 00 00 00 » est ramené à 8 chiffres.
const maliDigits = (value) => {
  let digits = String(value ?? "").replace(/\D/g, "");
  if (digits.startsWith("223") && digits.length > 8) digits = digits.slice(3);
  return digits.slice(0, 8);
};
const formatMali = (digits) => digits.replace(/(\d{2})(?=\d)/g, "$1 ").trim();

const fieldIcon = (name) => h("span", { class: "ika-auth-field-icon", "aria-hidden": "true" }, icon(name));
const labelled = (label, ...content) => h("label", { class: "ika-auth-field" }, h("span", { class: "ika-auth-label" }, label), ...content);
const input = (label, name, attrs = {}, iconName = "") => labelled(label,
  h("span", { class: "ika-auth-input-wrap" }, iconName ? fieldIcon(iconName) : null,
    h("input", { class: `ika-auth-input${iconName ? " has-icon" : ""}`, name, ...attrs })));

// Champ mot de passe : cadenas, bouton Afficher/Masquer avec œil.
const passwordField = (label, name, autocomplete, { placeholder = "••••••••", onInput } = {}) => {
  const control = h("input", { class: "ika-auth-input has-icon has-action", name, type: "password", autocomplete, required: true, minlength: "8", placeholder, onInput });
  const toggleText = h("span", null, "Afficher");
  const toggle = h("button", { type: "button", class: "ika-auth-password-toggle", "aria-label": "Afficher le mot de passe", onClick: () => {
    const show = control.type === "password";
    control.type = show ? "text" : "password";
    toggleText.textContent = show ? "Masquer" : "Afficher";
    toggle.replaceChildren(icon(show ? "eye-off" : "eye"), toggleText);
    toggle.setAttribute("aria-label", show ? "Masquer le mot de passe" : "Afficher le mot de passe");
  } }, icon("eye"), toggleText);
  return { control, node: labelled(label, h("span", { class: "ika-auth-input-wrap" }, fieldIcon("lock"), control, toggle)) };
};

// Indicateur de robustesse : conseil visuel uniquement, la règle serveur (8 caractères) reste seule contraignante.
const passwordMeter = () => {
  const text = h("b", null, "Non défini");
  const criteria = {
    length: h("span", null, "• 8+ caractères"),
    upper: h("span", null, "• 1 majuscule"),
    number: h("span", null, "• 1 chiffre"),
  };
  const node = h("div", { class: "ika-auth-meter", "data-level": "0" },
    h("div", { class: "ika-auth-meter-bars", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i")),
    h("div", { class: "ika-auth-meter-row" }, h("span", null, "Niveau de sécurité"), text),
    h("div", { class: "ika-auth-meter-crit" }, Object.values(criteria)));
  const labels = ["Non défini", "Faible", "Moyen", "Bon", "Excellent"];
  const update = (value) => {
    const v = String(value ?? "");
    const ok = { length: v.length >= 8, upper: /[A-ZÀ-Ý]/.test(v), number: /\d/.test(v) };
    for (const [key, el] of Object.entries(criteria)) el.classList.toggle("is-ok", ok[key]);
    const level = !v ? 0 : Math.min(4, 1 + (ok.length ? 1 : 0) + (ok.upper && ok.number ? 1 : 0) + (v.length >= 12 && /[^A-Za-z0-9]/.test(v) ? 1 : 0));
    node.setAttribute("data-level", String(level));
    text.textContent = labels[level];
  };
  return { node, update };
};

export async function loginPage() {
  if (S.user) return go("/profil");
  const params = currentRoute().params;
  const nextRaw = params.get("next") || "/";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";
  const googleNote = GOOGLE_NOTES[params.get("google") ?? ""];
  let mode = "login";
  let googleOn = false;
  let step = "auth";
  let otpDemoHint = "";
  let otpPhone = "";
  let otpMessage = "";
  let working = false;
  let usernameManuallyEdited = false;
  let registrationTarget = "";
  let resendAt = 0;
  let resendTimer = 0;
  const root = h("div", { class: "ika-auth-page" });
  // Le pied de page rendu par le serveur masque « Mentions légales » quand le texte n'est pas
  // publié (la route répond 404). On applique la même règle ici pour ne pas offrir un lien mort.
  let hasMentions = false;
  try { hasMentions = (await api("/platform-settings"))?.hasMentions === true; } catch { hasMentions = false; }

  const goNext = () => go(next);
  const themeToggle = () => {
    const rootEl = document.documentElement;
    const nextTheme = rootEl.dataset.theme === "dark" ? "light" : "dark";
    rootEl.dataset.theme = nextTheme;
    rootEl.style.colorScheme = nextTheme;
    try { localStorage.setItem("ika_theme", nextTheme); } catch { /* stockage indisponible */ }
  };
  // Les panneaux (langue, menu) s'ouvrent sur place : aucune ré-écriture de la page, donc aucune saisie perdue.
  const panels = () => ({
    language: [root.querySelector("[data-panel='language']"), root.querySelector("[data-trigger='language']")],
    menu: [root.querySelector("[data-panel='menu']"), root.querySelector("[data-trigger='menu']")],
  });
  const closePanels = (except = "") => {
    for (const [name, [panel, trigger]] of Object.entries(panels())) {
      if (!panel || name === except) continue;
      panel.hidden = true;
      trigger?.setAttribute("aria-expanded", "false");
    }
  };
  const togglePanel = (kind) => {
    const [panel, trigger] = panels()[kind];
    if (!panel) return;
    const open = panel.hidden;
    closePanels(kind);
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  };
  const onDocumentClick = (event) => {
    if (!root.isConnected) { document.removeEventListener("click", onDocumentClick); document.removeEventListener("keydown", onDocumentKey); return; }
    if (!event.target.closest?.(".ika-auth-menu-anchor")) closePanels();
  };
  const onDocumentKey = (event) => { if (event.key === "Escape") closePanels(); };
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onDocumentKey);

  const setBusy = (button, busy, text) => {
    if (!button) return;
    button.disabled = busy;
    button.textContent = busy ? "Veuillez patienter…" : text;
  };
  const feature = (iconName, title, body, gold = false) => h("div", { class: "ika-auth-feature" },
    h("span", { class: `ika-auth-feature-icon${gold ? " is-gold" : ""}`, "aria-hidden": "true" }, icon(iconName)),
    h("div", null, h("h3", null, title), h("p", null, body)));

  const header = () => h("header", { class: "ika-auth-topbar" },
    h("div", { class: "ika-auth-top-left" },
      h("a", { href: "#/", class: "ika-auth-brand", "aria-label": `${brand()}, accueil` },
        authLogoTile(),
        h("span", { class: "ika-auth-brand-text" }, h("strong", null, ...brandWords()), h("small", null, "L'IMMOBILIER SIMPLEMENT"))),
      h("span", { class: "ika-auth-top-sep", "aria-hidden": "true" }),
      h("a", { href: "#/", class: "ika-auth-home-link", "aria-label": "Retour à l'accueil" }, icon("arrow-left"), h("span", null, "Retour à l'accueil"))),
    h("div", { class: "ika-auth-top-actions" },
      h("button", { class: "ika-auth-icon-btn ika-auth-theme", type: "button", title: "Changer de thème (sombre / clair)", "aria-label": "Basculer entre le thème sombre et le thème clair", onClick: themeToggle },
        icon("sun", "ika-auth-sun"), icon("moon", "ika-auth-moon")),
      // Pas de bouton « Connexion » ici : on est déjà sur l'écran de connexion.
      // Le passage connexion / inscription se fait par les onglets de la carte.
      h("div", { class: "ika-auth-menu-anchor ika-auth-lang-anchor" },
        languageButton({ className: "ika-auth-language", onClick: () => togglePanel("language") }),
        languageMenu({ className: "ika-auth-popover", onPick: () => closePanels() })),
      h("div", { class: "ika-auth-menu-anchor" },
        h("button", { class: "ika-auth-icon-btn", type: "button", title: "Ouvrir le menu", "aria-label": "Ouvrir le menu", "data-trigger": "menu", "aria-expanded": "false", onClick: () => togglePanel("menu") }, icon("list")),
        h("nav", { class: "ika-auth-popover ika-auth-main-menu", "aria-label": "Menu", "data-panel": "menu", hidden: true },
          h("a", { href: "#/" }, icon("home"), "Accueil"),
          h("a", { href: "#/annonces" }, icon("search"), "Toutes les annonces"),
          h("a", { href: "#/annonces?t=Vente" }, icon("tag"), "Acheter"),
          h("a", { href: "#/annonces?t=Location" }, icon("key"), "Louer"),
          h("a", { href: "#/annonces?category=Terrain" }, icon("ruler"), "Terrains"),
          h("a", { href: "#/carte" }, icon("pin"), "Carte"),
          h("a", { href: "#/decouvrir" }, icon("sparkles"), "Découvrir"),
          h("a", { href: "#/annonceurs" }, icon("building"), "Annonceurs"),
          h("a", { href: "#/partenaires" }, icon("building"), "Partenaires"),
          h("a", { href: "#/confiance" }, icon("shield-check"), "Centre de confiance")))));

  const hero = () => h("section", { class: "ika-auth-hero" },
    h("div", { class: "ika-auth-trust-pill" }, h("i"), "Plateforme immobilière au Mali"),
    h("div", { class: "ika-auth-hero-copy" },
      h("h1", null, "Trouvez ou publiez votre bien immobilier ", h("span", null, "en toute confiance"), "."),
      h("p", { class: "ika-auth-hero-intro" }, "Terrains, maisons, appartements, studios, locaux commerciaux et bureaux à Bamako et partout au Mali.")),
    h("div", { class: "ika-auth-features" },
      feature("shield-check", "Annonces vérifiées et relues avant publication", "Chaque offre immobilière est contrôlée par notre équipe pour garantir des informations fiables."),
      feature("phone", "Connexion flexible & numéro +223 vérifié par SMS", "Accédez avec votre identifiant unique (@), e-mail ou téléphone déjà vérifié, puis certifiez votre numéro par SMS.", true),
      feature("map", "Recherche interactive sur carte au Mali", "Explorez les biens et les quartiers de Bamako et des capitales régionales.")),
    h("div", { class: "ika-auth-coverage" }, h("div", null,
      h("small", null, "🇲🇱 COUVERTURE NATIONALE"),
      h("strong", null, "Bamako, Sikasso, Ségou, Mopti…")),
      h("span", { class: "ika-auth-avatars", "aria-hidden": "true" }, h("i", null, "I"), h("i", null, "K"), h("i", null, "+"))));
  const mobileBrand = () => h("div", { class: "ika-auth-mobile-brand" },
    h("div", null, h("strong", null, ...brandWords()), h("small", null, "• L'IMMOBILIER SIMPLEMENT")),
    h("p", null, "La plateforme immobilière du Mali : terrains, maisons, appartements, studios, locaux commerciaux et bureaux."));
  // Logo et nom du site en tête des cartes d'inscription et de vérification : logo = réglage Superadmin (/site-header), nom = brand().
  const cardBrand = () => h("div", { class: "ika-auth-card-brand" },
    authLogoTile(),
    h("div", { class: "ika-auth-brand-text" }, h("strong", null, ...brandWords()), h("small", null, "L'IMMOBILIER SIMPLEMENT")));
  const cardFoot = () => h("div", { class: "ika-auth-card-foot" },
    h("span", null, icon("shield-check"), "Connexion chiffrée SSL"),
    hasMentions ? h("a", { href: "/mentions-legales" }, "Mentions légales") : null);
  const tab = (value, label, iconName) => h("button", { type: "button", class: `ika-auth-tab${mode === value ? " active" : ""}`, role: "tab", "aria-selected": String(mode === value), onClick: () => { mode = value; draw(); } }, icon(iconName), h("span", null, label));

  function draw() {
    clearInterval(resendTimer);
    mount(app, root);
    mount(root,
      header(),
      h("div", { class: "ika-auth-layout" }, // #app est déjà l'élément <main>

        hero(),
        h("section", { class: "ika-auth-card-wrap" },
          step === "auth" ? drawAuthCard() : drawOtpCard(),
          mobileBrand())));
  }

  function drawAuthCard() {
    const loginMode = mode === "login";
    const card = h("div", { class: "ika-auth-card" },
      loginMode ? null : cardBrand(),
      h("div", { class: "ika-auth-card-heading" },
        h("div", null, h("h2", null, loginMode ? `Bienvenue sur ${brandUpper()}` : `Rejoignez ${brandUpper()}`),
          h("p", null, loginMode ? "Connectez-vous pour gérer vos recherches et annonces" : "Créez votre compte en quelques instants")),
        h("span", { class: "ika-auth-lock", "aria-hidden": "true" }, icon(loginMode ? "lock" : "user-plus"))),
      h("div", { class: "ika-auth-tabs", role: "tablist", "aria-label": "Connexion ou inscription" }, tab("login", "Connexion", "lock"), tab("register", "Inscription", "user-plus")));
    if (googleNote) card.append(h("p", { class: "ika-auth-alert", role: "alert" }, googleNote));
    if (loginMode) {
      if (googleOn) card.append(
        h("button", { type: "button", class: "ika-auth-google", onClick: async () => {
          try {
            const choice = await askDataConsent();
            if (!choice) return toast("Connexion annulée.", true);
            acceptAllIfNoChoice();
            location.href = `/api/auth/google?terms=1&consent=${choice}&next=${encodeURIComponent(next)}`;
          } catch (error) { fail(error); }
        } }, googleLogo(), "Continuer avec Google"),
        h("div", { class: "ika-auth-separator" }, h("span", null, "OU AVEC VOTRE IDENTIFIANT")));
      const badge = h("span", { class: "ika-auth-badge", "aria-hidden": "true" }, "Identifiant @");
      const identifier = h("input", { class: "ika-auth-input has-icon has-badge", name: "identifier", type: "text", autocomplete: "username", placeholder: "@moussa_bko, +223 70 00 00 00 ou e-mail", required: true,
        onInput: (event) => { badge.textContent = identifierKind(event.target.value); } });
      const password = passwordField("Mot de passe (8 caractères au moins)", "password", "current-password");
      const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
        event.preventDefault();
        if (working) return;
        const data = new FormData(form);
        const identifierValue = String(data.get("identifier") ?? "").trim();
        const passwordValue = String(data.get("password") ?? "");
        if (!identifierValue || !passwordValue) return toast("Renseignez votre identifiant et votre mot de passe.", true);
        working = true; setBusy(submit, true, "Me connecter");
        try {
          await api("/auth/login", { method: "POST", body: { identifier: identifierValue, password: passwordValue } });
          await refreshSession();
          if ((await api("/mfa/pending").catch(() => ({ pending: false }))).pending) return go(`/verification?next=${encodeURIComponent(next)}`);
          toast("Connexion réussie.");
          goNext();
        } catch (error) { fail(error); }
        finally { working = false; setBusy(submit, false, "Me connecter"); }
      } },
        labelled("Identifiant unique, téléphone ou e-mail", h("span", { class: "ika-auth-input-wrap" }, fieldIcon("at-sign"), identifier, badge)),
        password.node,
        h("div", { class: "ika-auth-form-meta" }, h("span", null, "Connexion sécurisée"), h("a", { href: "#/mot-de-passe-oublie" }, "Mot de passe oublié ?")));
      const submit = h("button", { type: "submit", class: "ika-auth-submit" }, "Me connecter");
      form.append(submit);
      card.append(form);
    } else {
      let suggestionIndex = 0;
      let accountKindValue = "INDIVIDUAL";
      const accountKindSelect = h("select", { class: "ika-auth-input", name: "accountKind", value: accountKindValue,
        onChange: (event) => { accountKindValue = event.target.value; renderMarketplaceRoles(); } },
        h("option", { value: "INDIVIDUAL" }, "Particulier"),
        h("option", { value: "PROFESSIONAL" }, "Professionnel"));
      const marketplaceRoleSelect = h("select", { class: "ika-auth-input", name: "marketplaceRole" });
      const roleChoices = {
        INDIVIDUAL: [["BUYER", "Acheteur"], ["TENANT", "Locataire"], ["OWNER", "Propriétaire"]],
        PROFESSIONAL: [["AGENCY", "Agence immobilière"], ["AGENT", "Agent immobilier"], ["BROKER", "Démarcheur mandaté"]],
      };
      function renderMarketplaceRoles() {
        marketplaceRoleSelect.replaceChildren(...roleChoices[accountKindValue].map(([value, label]) =>
          h("option", { value }, label)));
      }
      renderMarketplaceRoles();
      const accountKindField = labelled("Type de compte", accountKindSelect);
      const marketplaceRoleField = labelled("Votre rôle", marketplaceRoleSelect);
      const nameField = input("Nom complet ou de votre agence", "name", {
        type: "text", autocomplete: "name", placeholder: "Ex. : Moussa Coulibaly ou Agence Immobilière Kéléya", required: true,
        onInput: (event) => { if (!usernameManuallyEdited) applyUsernameSuggestion(event.target.value, false); }
      }, "user");
      const usernameInput = h("input", {
        id: "ika-auth-username", class: "ika-auth-input has-at has-tag", name: "username", type: "text",
        autocomplete: "username", placeholder: "moussa_bko", minlength: "3", maxlength: "24",
        required: true, onInput: () => { usernameManuallyEdited = true; }
      });
      const applyUsernameSuggestion = (fullName, manual = true) => {
        const base = String(fullName || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
          .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 18);
        const suffixes = ["_bko", "_ml", "_immo", "223", "_pro"];
        const samples = ["moussa_bko", "aminata_ml", "ibrahim_immo", "fatoumata223", "sekou_bamako"];
        const candidate = base.length >= 3
          ? `${base}${suffixes[suggestionIndex++ % suffixes.length]}`.slice(0, 24)
          : samples[suggestionIndex++ % samples.length];
        usernameInput.value = candidate;
        if (manual) usernameManuallyEdited = true;
      };
      const usernameField = h("div", { class: "ika-auth-field" },
        h("div", { class: "ika-auth-field-head" },
          h("label", { for: "ika-auth-username", class: "ika-auth-label" }, "Identifiant unique (@username)"),
          h("button", { type: "button", class: "ika-auth-suggest", onClick: () => {
            const fullName = String(nameField.querySelector("input")?.value ?? "");
            applyUsernameSuggestion(fullName, true);
          } }, icon("sparkles"), "Suggérer")),
        h("div", { class: "ika-auth-input-wrap" },
          h("span", { class: "ika-auth-at", "aria-hidden": "true" }, "@"), usernameInput,
          h("span", { class: "ika-auth-tag", "aria-hidden": "true" }, "Obligatoire")),
        h("small", { class: "ika-auth-username-help" }, "Permet de vous connecter immédiatement sans adresse e-mail. L'unicité est vérifiée à la création du compte."));
      const emailField = h("div", { class: "ika-auth-field" },
        h("div", { class: "ika-auth-field-head is-wrap" },
          h("label", { for: "ika-auth-email", class: "ika-auth-label" }, "Adresse e-mail"),
          h("span", { class: "ika-auth-pill" }, "Facultative — recommandée pour la récupération")),
        h("span", { class: "ika-auth-input-wrap" }, fieldIcon("mail"),
          h("input", { id: "ika-auth-email", class: "ika-auth-input has-icon", name: "email", type: "email", autocomplete: "email", placeholder: "Optionnel — ex : moussa@exemple.ml" })));
      const phoneInput = h("input", { id: "ika-auth-phone", class: "ika-auth-input", name: "phone", type: "tel", inputmode: "numeric", autocomplete: "tel-national", placeholder: "70 00 00 00", required: true,
        onInput: (event) => { event.target.value = formatMali(maliDigits(event.target.value)); } });
      const phoneField = h("div", { class: "ika-auth-field" },
        h("div", { class: "ika-auth-field-head" },
          h("label", { for: "ika-auth-phone", class: "ika-auth-label" }, "Numéro de téléphone (+223)"),
          h("span", { class: "ika-auth-pill is-gold" }, "Vérifié par SMS à l'étape suivante")),
        h("div", { class: "ika-auth-phone-row" },
          h("span", { class: "ika-auth-country" }, maliFlag(), h("b", null, "+223")), phoneInput),
        h("small", { class: "ika-auth-username-help" }, "Sert de récupération de secours (en l'absence d'e-mail) une fois vérifié par SMS."));
      const meter = passwordMeter();
      const password = passwordField("Mot de passe (8 caractères au moins)", "password", "new-password", { placeholder: "Créez un mot de passe robuste", onInput: (event) => meter.update(event.target.value) });
      const submitLabel = `Créer mon compte ${brandUpper()}`;
      const form = h("form", { class: "ika-auth-form is-register", onSubmit: async (event) => {
        event.preventDefault();
        if (working) return;
        const data = new FormData(form);
        const name = String(data.get("name") ?? "").trim();
        const selectedAccountKind = String(data.get("accountKind") ?? "INDIVIDUAL");
        const selectedMarketplaceRole = String(data.get("marketplaceRole") ?? "BUYER");
        const username = String(data.get("username") ?? "").trim().replace(/^@/, "").toLowerCase();
        const phoneDigits = maliDigits(data.get("phone"));
        const email = String(data.get("email") ?? "").trim();
        const passwordValue = String(data.get("password") ?? "");
        const accept = data.get("acceptTerms") === "on";
        if (name.length < 2) return toast("Indiquez votre nom complet.", true);
        if (!/^[a-z0-9_]{3,24}$/.test(username)) return toast("L'identifiant doit contenir de 3 à 24 caractères : lettres, chiffres ou _.", true);
        if (phoneDigits.length !== 8) return toast("Saisissez un numéro malien valide à 8 chiffres (sans l'indicatif +223).", true);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast("Adresse e-mail invalide.", true);
        if (passwordValue.length < 8) return toast("Le mot de passe doit contenir au moins 8 caractères.", true);
        if (!accept) return toast("Veuillez accepter les conditions d'utilisation.", true);
        working = true; setBusy(submit, true, submitLabel);
        try {
          // La case unique accepte les conditions, pas les catégories facultatives.
          // Conserver un choix de confidentialité déjà valide ; sans choix, refuser toutes les catégories facultatives.
          if (!readConsent()) saveConsent([]);
          let body = { name, username, email: email || null, password: passwordValue, acceptTerms: true, dataConsent: "essential", accountKind: selectedAccountKind, marketplaceRole: selectedMarketplaceRole };
          // TASK-019 : le type choisi oriente seulement la redirection après le code OTP.
          // Le type réel du compte n'est donné que par l'équipe, à l'approbation de la demande « Devenir annonceur ».
          registrationTarget = selectedMarketplaceRole === "AGENCY"
            ? "/devenir-annonceur?type=agence"
            : ["OWNER", "AGENT", "BROKER"].includes(selectedMarketplaceRole) ? "/devenir-annonceur?type=particulier" : "";
          const ref = pendingReferral();
          if (ref) body = { ...body, referralCode: ref, referralOrigin: "LINK" };
          await api("/auth/register", { method: "POST", body });
          await refreshSession();
          trackConversion("registration");
          clearReferral();
          otpPhone = `+223${phoneDigits}`;
          toast("Compte créé. Passons à la vérification de votre numéro.");
          await sendOtp();
        } catch (error) {
          fail(error);
          if (S.user) { step = "otp"; draw(); }
        } finally { working = false; }
      } },
        accountKindField,
        marketplaceRoleField,
        nameField,
        usernameField,
        emailField,
        phoneField,
        h("div", { class: "ika-auth-field" }, password.node, meter.node),
        h("label", { class: "ika-auth-terms" }, h("input", { type: "checkbox", name: "acceptTerms", required: true }),
          h("span", null, "J'accepte les ", h("a", { href: "/conditions", target: "_blank", rel: "noopener" }, "Conditions d'utilisation"),
            " et la ", h("a", { href: "/confidentialite", target: "_blank", rel: "noopener" }, "Politique de confidentialité"), ` de ${brandUpper()}.`)));
      const submit = h("button", { type: "submit", class: "ika-auth-submit" }, submitLabel);
      form.append(submit);
      card.append(form);
    }
    card.append(cardFoot());
    return card;
  }

  async function sendOtp() {
    step = "otp";
    resendAt = 0;
    draw();
    try {
      const result = await api("/me/otp", {
        method: "POST",
        body: { phone: otpPhone }
      });
      otpDemoHint = result.demo ? String(result.hint ?? "") : "";
      otpMessage = result.message ?? (result.demo ? "Mode démonstration : aucun SMS réel n'a été envoyé." : "Code envoyé par SMS.");
      resendAt = Date.now() + 45000;
      draw();
    } catch (error) {
      otpMessage = `Le compte est créé, mais la vérification n’a pas pu démarrer. ${error instanceof Error ? error.message : "Envoi du code impossible."} Le numéro n’a pas été enregistré ni certifié. Vous pourrez réessayer lorsque le service sera disponible.`;
      otpDemoHint = "";
      draw();
    }
  }

  function drawOtpCard() {
    const codeInput = h("input", { type: "hidden", name: "code" });
    const boxes = [];
    const sync = () => { codeInput.value = boxes.map((box) => box.value).join(""); };
    for (let index = 0; index < 6; index++) {
      boxes.push(h("input", { class: "ika-auth-otp-box", type: "text", inputmode: "numeric", maxlength: "1", autocomplete: index === 0 ? "one-time-code" : "off", "aria-label": `Chiffre ${index + 1}`,
        onInput: (event) => {
          event.target.value = event.target.value.replace(/\D/g, "").slice(-1);
          sync();
          if (event.target.value && index < 5) boxes[index + 1].focus();
        },
        onKeyDown: (event) => {
          if (event.key === "Backspace" && !event.target.value && index > 0) { boxes[index - 1].value = ""; boxes[index - 1].focus(); sync(); }
          else if (event.key === "ArrowLeft" && index > 0) boxes[index - 1].focus();
          else if (event.key === "ArrowRight" && index < 5) boxes[index + 1].focus();
        },
        onPaste: (event) => {
          const digits = String(event.clipboardData?.getData("text") ?? "").replace(/\D/g, "").slice(0, 6);
          if (!digits) return;
          event.preventDefault();
          boxes.forEach((box, position) => { box.value = digits[position] ?? ""; });
          sync();
          boxes[Math.min(digits.length, 6) - 1]?.focus();
        } }));
    }
    const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
      event.preventDefault();
      const code = String(new FormData(form).get("code") ?? "").replace(/\D/g, "");
      if (code.length !== 6) return toast("Saisissez les 6 chiffres du code.", true);
      const button = form.querySelector("button[type=submit]");
      setBusy(button, true, "Confirmer mon numéro");
      try {
        const result = await api("/me/otp/verify", { method: "POST", body: { code } });
        await refreshSession();
        if (result.verifiedBySms) toast("Votre numéro est vérifié par SMS.");
        else toast("Code validé en mode démonstration : le numéro n'est pas certifié par SMS.", true);
        if (registrationTarget) go(registrationTarget);
        else goNext();
      } catch (error) { fail(error); setBusy(button, false, "Confirmer mon numéro"); }
    } },
      h("div", { class: "ika-auth-otp-box-wrap" },
        h("span", { class: "ika-auth-label" }, "Code de vérification à 6 chiffres"),
        h("div", { class: "ika-auth-otp-grid" }, boxes), codeInput),
      h("button", { type: "submit", class: "ika-auth-submit" }, "Confirmer mon numéro"));
    const sendAgain = h("button", { type: "button", class: "ika-auth-secondary", onClick: sendOtp }, "Renvoyer le code SMS");
    const tick = () => {
      const left = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      sendAgain.disabled = left > 0;
      sendAgain.textContent = left > 0 ? `Renvoyer dans ${left}s` : "Renvoyer le code SMS";
      if (left <= 0 || !sendAgain.isConnected) clearInterval(resendTimer);
    };
    tick();
    if (resendAt > Date.now()) resendTimer = setInterval(tick, 1000);
    return h("div", { class: "ika-auth-card" },
      cardBrand(),
      h("div", { class: "ika-auth-card-heading" }, h("div", null, h("h2", null, "Vérifiez votre téléphone"),
        h("p", null, "Une dernière étape pour sécuriser votre compte.")), h("span", { class: "ika-auth-lock", "aria-hidden": "true" }, icon("check"))),
      h("div", { class: "ika-auth-otp-summary" }, h("strong", null, "Numéro à vérifier"), h("span", null, `+223 ${formatMali(maliDigits(otpPhone))}`)),
      otpMessage ? h("p", { class: "ika-auth-alert", role: "status" }, otpMessage) : null,
      otpDemoHint ? h("p", { class: "ika-auth-demo" }, "Code fourni par le serveur de démonstration : ", h("strong", null, otpDemoHint)) : null,
      form,
      h("div", { class: "ika-auth-resend-row" }, h("span", null, "Vous n'avez rien reçu ?"), sendAgain),
      h("p", { class: "ika-auth-footnote" }, "La validation du code est nécessaire pour terminer cette étape. Sans SMS disponible, vous pourrez réessayer lorsque le service sera rétabli."),
      cardFoot());
  }

  draw();
  syncAuthLogo(root);
  api("/config/auth").then((config) => { googleOn = Boolean(config?.google); if (step === "auth" && mode === "login") draw(); }).catch(() => undefined);
}
