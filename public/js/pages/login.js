import { api, fail, h, mount, toast } from "/js/dom.js";
import { S, app, refreshSession } from "/js/core/state.js";
import { brand, brandUpper } from "/js/core/brand.js";
import { currentRoute, go } from "/js/core/router.js";
import { askDataConsent } from "/js/components/data-consent.js";
import { acceptAllIfNoChoice, readConsent, saveConsent } from "/js/core/consent.js";
import { trackConversion } from "/js/core/marketing.js";
import { clearReferral, pendingReferral } from "/js/core/referral-link.js";
import { icon } from "/js/icons.js";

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
const logo = () => h("img", { src: "/media/logo-ika-so.webp", alt: brandUpper(), class: "ika-auth-logo" });
const input = (label, name, attrs = {}) => h("label", { class: "ika-auth-field" },
  h("span", null, label),
  h("input", { class: "ika-auth-input", name, ...attrs }));
const passwordInput = (label, name, autocomplete) => {
  const control = h("input", { class: "ika-auth-input", name, type: "password", autocomplete, required: true, minlength: "8" });
  const toggle = h("button", { type: "button", class: "ika-auth-password-toggle", "aria-label": "Afficher le mot de passe", onClick: () => {
    const show = control.type === "password";
    control.type = show ? "text" : "password";
    toggle.textContent = show ? "Masquer" : "Afficher";
    toggle.setAttribute("aria-label", show ? "Masquer le mot de passe" : "Afficher le mot de passe");
  } }, "Afficher");
  return h("label", { class: "ika-auth-field" }, h("span", null, label), h("span", { class: "ika-auth-password-wrap" }, control, toggle));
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
  let registrationDisplayRole = "";
  const root = h("div", { class: "ika-auth-page" });

  const goNext = () => go(next);
  const themeToggle = () => {
    const rootEl = document.documentElement;
    const nextTheme = rootEl.dataset.theme === "dark" ? "light" : "dark";
    rootEl.dataset.theme = nextTheme;
    rootEl.style.colorScheme = nextTheme;
    try { localStorage.setItem("ika_theme", nextTheme); } catch { /* stockage indisponible */ }
  };
  let languageOpen = false;
  let menuOpen = false;
  const togglePanel = (kind) => {
    if (kind === "language") { languageOpen = !languageOpen; menuOpen = false; }
    else { menuOpen = !menuOpen; languageOpen = false; }
    draw();
  };
  const setBusy = (button, busy, text) => {
    if (!button) return;
    button.disabled = busy;
    button.textContent = busy ? "Veuillez patienter…" : text;
  };
  const feature = (symbol, title, body, gold = false) => h("div", { class: "ika-auth-feature" },
    h("span", { class: `ika-auth-feature-icon${gold ? " is-gold" : ""}`, "aria-hidden": "true" }, symbol),
    h("div", null, h("h3", null, title), h("p", null, body)));
  const header = () => h("header", { class: "ika-auth-topbar" },
    h("a", { href: "#/", class: "ika-auth-home-link", "aria-label": "Retour à l'accueil" }, icon("arrow-left"), "Retour à l'accueil"),
    h("div", { class: "ika-auth-top-actions" },
      h("button", { class: "ika-auth-icon-btn", type: "button", title: "Changer de thème", "aria-label": "Basculer le thème clair ou sombre", onClick: themeToggle }, "◐"),
      h("a", { class: "ika-auth-login-link", href: "#/connexion" }, icon("lock"), "Connexion"),
      h("div", { class: "ika-auth-menu-anchor" },
        h("button", { class: "ika-auth-language", type: "button", "aria-expanded": String(languageOpen), onClick: () => togglePanel("language") }, "FR", icon("chevron-down")),
        languageOpen ? h("div", { class: "ika-auth-popover", role: "menu" },
          h("button", { type: "button", role: "menuitem", class: "is-current", onClick: () => { languageOpen = false; draw(); } }, "🇫🇷 Français · sélectionné"),
          h("p", { class: "ika-auth-popover-note" }, "Le français est la langue actuellement disponible dans l'application.")) : null),
      h("div", { class: "ika-auth-menu-anchor" },
        h("button", { class: "ika-auth-icon-btn", type: "button", title: "Ouvrir le menu", "aria-label": "Ouvrir le menu", "aria-expanded": String(menuOpen), onClick: () => togglePanel("menu") }, icon("list")),
        menuOpen ? h("nav", { class: "ika-auth-popover ika-auth-main-menu", "aria-label": "Menu" },
          h("a", { href: "#/" }, icon("home"), "Accueil"),
          h("a", { href: "#/annonces" }, icon("search"), "Rechercher un bien"),
          h("a", { href: "#/annonceurs" }, icon("building"), "Annonceurs"),
          h("a", { href: "#/connexion" }, icon("user"), "Connexion / Inscription")) : null)));
  const hero = () => h("section", { class: "ika-auth-hero" },
    h("div", { class: "ika-auth-trust-pill" }, h("i", null), "Plateforme immobilière au Mali"),
    h("h1", null, "Trouvez ou publiez votre bien immobilier ", h("span", null, "en toute confiance.")),
    h("p", { class: "ika-auth-hero-intro" }, "Terrains, maisons, appartements, studios, locaux commerciaux et bureaux à Bamako et partout au Mali."),
    h("div", { class: "ika-auth-features" },
      feature("✓", "Annonces vérifiées et relues", "Les offres sont contrôlées avant leur publication."),
      feature("⌕", "Connexion flexible", "Identifiant unique, e-mail ou téléphone déjà vérifié par SMS.", true),
      feature("⌖", "Recherche immobilière", "Explorez les biens et les quartiers partout au Mali.")),
    h("div", { class: "ika-auth-coverage" }, h("div", null,
      h("small", null, "🇲🇱 COUVERTURE NATIONALE"),
      h("strong", null, "Bamako, Sikasso, Ségou, Mopti…")),
      h("span", { class: "ika-auth-avatars", "aria-hidden": "true" }, h("i", null, "I"), h("i", null, "K"), h("i", null, "+"))));
  const tab = (value, label) => h("button", { type: "button", class: `ika-auth-tab${mode === value ? " active" : ""}`, role: "tab", "aria-selected": String(mode === value), onClick: () => { mode = value; draw(); } }, label);

  function draw() {
    mount(app, root);
    mount(root,
      header(),
      h("main", { class: "ika-auth-layout" },
        hero(),
        h("section", { class: "ika-auth-card-wrap" },
          step === "auth" ? drawAuthCard() : drawOtpCard())));
  }

  function drawAuthCard() {
    const loginMode = mode === "login";
    const card = h("div", { class: "ika-auth-card" },
      h("div", { class: "ika-auth-card-heading" },
        h("div", null, h("h2", null, loginMode ? `Bienvenue sur ${brand()}` : `Rejoignez ${brand()}`),
          h("p", null, loginMode ? "Connectez-vous pour gérer vos recherches et annonces." : "Créez votre compte en quelques instants.")),
        h("span", { class: "ika-auth-lock", "aria-hidden": "true" }, loginMode ? "⌑" : "＋")),
      h("div", { class: "ika-auth-tabs", role: "tablist", "aria-label": "Connexion ou inscription" }, tab("login", "Connexion"), tab("register", "Inscription")));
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
        } }, h("b", null, "G"), "Continuer avec Google"),
        h("div", { class: "ika-auth-separator" }, "OU AVEC VOTRE IDENTIFIANT"));
      const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
        event.preventDefault();
        if (working) return;
        const data = new FormData(form);
        const identifier = String(data.get("identifier") ?? "").trim();
        const password = String(data.get("password") ?? "");
        if (!identifier || !password) return toast("Renseignez votre identifiant et votre mot de passe.", true);
        working = true; setBusy(submit, true, "Me connecter");
        try {
          await api("/auth/login", { method: "POST", body: { identifier, password } });
          await refreshSession();
          if ((await api("/mfa/pending").catch(() => ({ pending: false }))).pending) return go(`/verification?next=${encodeURIComponent(next)}`);
          toast("Connexion réussie.");
          goNext();
        } catch (error) { fail(error); }
        finally { working = false; setBusy(submit, false, "Me connecter"); }
      } },
        input("Identifiant unique, téléphone ou e-mail", "identifier", { type: "text", autocomplete: "username", placeholder: "@votre_identifiant, +223 70 00 00 00 ou e-mail", required: true }),
        passwordInput("Mot de passe", "password", "current-password"),
        h("div", { class: "ika-auth-form-meta" }, h("span", null, "Connexion sécurisée"), h("a", { href: "#/mot-de-passe-oublie" }, "Mot de passe oublié ?")));
      const submit = h("button", { type: "submit", class: "ika-auth-submit" }, "Me connecter");
      form.append(submit);
      card.append(form,
        h("p", { class: "ika-auth-footnote" }, "Le numéro de téléphone peut être vérifié par SMS depuis votre compte. Seul un numéro vérifié par SMS permet la récupération par téléphone."));
    } else {
      let suggestionIndex = 0;
      const accountType = h("select", { class: "ika-auth-input", name: "accountType", required: true },
        h("option", { value: "CLIENT" }, "Client — je cherche une maison ou un terrain"),
        h("option", { value: "OWNER" }, "Propriétaire — je souhaite proposer un bien"),
        h("option", { value: "AGENCY" }, "Agence immobilière"));
      const accountTypeField = h("label", { class: "ika-auth-field" },
        h("span", null, "Je m'inscris en tant que :"), accountType);
      const nameField = input("Nom complet ou de votre agence", "name", {
        type: "text", autocomplete: "name", placeholder: "Votre nom et prénom", required: true,
        onInput: (event) => { if (!usernameManuallyEdited) applyUsernameSuggestion(event.target.value, false); }
      });
      const usernameInput = h("input", {
        id: "ika-auth-username", class: "ika-auth-input", name: "username", type: "text",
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
          h("label", { for: "ika-auth-username" }, "Identifiant unique (@)"),
          h("button", { type: "button", class: "ika-auth-suggest", onClick: () => {
            const fullName = String(nameField.querySelector("input")?.value ?? "");
            applyUsernameSuggestion(fullName, true);
          } }, "✧ Suggérer")),
        h("div", { class: "ika-auth-username-wrap" },
          h("span", { "aria-hidden": "true" }, "@"), usernameInput),
        h("small", { class: "ika-auth-username-help" }, "Choisissez une suggestion ou saisissez votre propre identifiant. L’unicité sera vérifiée lors de la création du compte."));
      const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
        event.preventDefault();
        if (working) return;
        const data = new FormData(form);
        const name = String(data.get("name") ?? "").trim();
        const selectedAccountType = String(data.get("accountType") ?? "CLIENT");
        const username = String(data.get("username") ?? "").trim().replace(/^@/, "").toLowerCase();
        const phone = String(data.get("phone") ?? "").trim();
        const email = String(data.get("email") ?? "").trim();
        const password = String(data.get("password") ?? "");
        const confirm = String(data.get("confirm") ?? "");
        const accept = data.get("acceptTerms") === "on";
        if (name.length < 2) return toast("Indiquez votre nom complet.", true);
        if (!/^[a-z0-9_]{3,24}$/.test(username)) return toast("L'identifiant doit contenir de 3 à 24 caractères : lettres, chiffres ou _.", true);
        const phoneDigits = phone.replace(/\D/g, "");
        if (!(phoneDigits.length === 8 || (phoneDigits.length === 11 && phoneDigits.startsWith("223")))) return toast("Saisissez un numéro malien valide à 8 chiffres (avec ou sans +223).", true);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast("Adresse e-mail invalide.", true);
        if (password.length < 8) return toast("Le mot de passe doit contenir au moins 8 caractères.", true);
        if (password !== confirm) return toast("Les deux mots de passe ne correspondent pas.", true);
        if (!accept) return toast("Veuillez accepter les conditions d'utilisation.", true);
        working = true; setBusy(submit, true, "Créer mon compte");
        try {
          // La case unique accepte les conditions, pas les catégories facultatives.
          // Conserver un choix de confidentialité déjà valide ; sans choix, refuser toutes les catégories facultatives.
          if (!readConsent()) saveConsent([]);
          let body = { name, username, email: email || null, password, acceptTerms: true, dataConsent: "essential" };
          registrationTarget = selectedAccountType === "AGENCY"
            ? "/devenir-annonceur?type=agence"
            : selectedAccountType === "OWNER" ? "/devenir-annonceur?type=particulier" : "";
          registrationDisplayRole = selectedAccountType === "AGENCY"
            ? "Agence immobilière"
            : selectedAccountType === "OWNER" ? "Propriétaire direct" : "";
          const ref = pendingReferral();
          if (ref) body = { ...body, referralCode: ref, referralOrigin: "LINK" };
          await api("/auth/register", { method: "POST", body });
          await refreshSession();
          trackConversion("registration");
          clearReferral();
          otpPhone = phone;
          toast("Compte créé. Passons à la vérification de votre numéro.");
          await sendOtp();
        } catch (error) {
          fail(error);
          if (S.user) { step = "otp"; draw(); }
        } finally { working = false; }
      } },
        accountTypeField,
        nameField,
        usernameField,
        input("Téléphone malien (+223)", "phone", { type: "tel", autocomplete: "tel", placeholder: "+223 70 00 00 00", required: true }),
        input("Adresse e-mail (facultatif)", "email", { type: "email", autocomplete: "email", placeholder: "vous@exemple.com" }),
        passwordInput("Mot de passe (8 caractères minimum)", "password", "new-password"),
        passwordInput("Confirmer le mot de passe", "confirm", "new-password"),
        h("label", { class: "ika-auth-terms" }, h("input", { type: "checkbox", name: "acceptTerms", required: true }), h("span", null, "J'accepte les conditions d'utilisation et la politique de confidentialité.")));
      const submit = h("button", { type: "submit", class: "ika-auth-submit" }, "Créer mon compte");
      form.append(submit);
      card.append(form, h("p", { class: "ika-auth-footnote" }, "Votre téléphone sera vérifié après la création du compte. L'e-mail reste facultatif."));
    }
    return card;
  }

  async function sendOtp() {
    step = "otp";
    draw();
    try {
      const result = await api("/me/otp", {
        method: "POST",
        body: { phone: otpPhone, ...(registrationDisplayRole ? { displayRole: registrationDisplayRole } : {}) }
      });
      otpDemoHint = result.demo ? String(result.hint ?? "") : "";
      otpMessage = result.message ?? (result.demo ? "Mode démonstration : aucun SMS réel n'a été envoyé." : "Code envoyé par SMS.");
      draw();
    } catch (error) {
      otpMessage = `Le compte est créé, mais la vérification n’a pas pu démarrer. ${error instanceof Error ? error.message : "Envoi du code impossible."} Le numéro n’a pas été enregistré ni certifié. Vous pourrez réessayer lorsque le service sera disponible.`;
      otpDemoHint = "";
      draw();
    }
  }

  function drawOtpCard() {
    const form = h("form", { class: "ika-auth-form", onSubmit: async (event) => {
      event.preventDefault();
      const code = String(new FormData(form).get("code") ?? "").replace(/\D/g, "");
      if (code.length !== 6) return toast("Saisissez les 6 chiffres du code.", true);
      const button = form.querySelector("button[type=submit]");
      setBusy(button, true, "Vérifier le code");
      try {
        const result = await api("/me/otp/verify", { method: "POST", body: { code } });
        await refreshSession();
        if (result.verifiedBySms) toast("Votre numéro est vérifié par SMS.");
        else toast("Code validé en mode démonstration : le numéro n'est pas certifié par SMS.", true);
        if (registrationTarget) go(registrationTarget);
        else goNext();
      } catch (error) { fail(error); setBusy(button, false, "Vérifier le code"); }
    } },
      input("Code de vérification à 6 chiffres", "code", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", pattern: "[0-9]{6}", placeholder: "••••••", required: true }));
    const sendAgain = h("button", { type: "button", class: "ika-auth-secondary", onClick: sendOtp }, "Renvoyer le code SMS");
    return h("div", { class: "ika-auth-card" },
      h("div", { class: "ika-auth-card-heading" }, h("div", null, h("h2", null, "Vérifiez votre téléphone"),
        h("p", null, "Une dernière étape pour sécuriser votre compte.")), h("span", { class: "ika-auth-lock" }, "✓")),
      h("div", { class: "ika-auth-otp-summary" }, h("strong", null, "Numéro à vérifier"), h("span", null, otpPhone)),
      otpMessage ? h("p", { class: "ika-auth-alert", role: "status" }, otpMessage) : null,
      otpDemoHint ? h("p", { class: "ika-auth-demo" }, "Code fourni par le serveur de démonstration : ", h("strong", null, otpDemoHint)) : null,
      form,
      sendAgain,
      h("p", { class: "ika-auth-footnote" }, "La validation du code est nécessaire pour terminer cette étape. Sans SMS disponible, vous pourrez réessayer lorsque le service sera rétabli."));
  }

  draw();
  api("/config/auth").then((config) => { googleOn = Boolean(config?.google); if (step === "auth" && mode === "login") draw(); }).catch(() => undefined);
}
