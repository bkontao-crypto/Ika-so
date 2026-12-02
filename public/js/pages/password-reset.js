// Mot de passe oublié : demander un lien par e-mail ou numéro vérifié, puis choisir un nouveau mot de passe.
import { api, fail, h, mount, toast } from "/js/dom.js";
import { S, app } from "/js/core/state.js";
import { currentRoute, go } from "/js/core/router.js";
import { field, passwordField } from "/js/components/ui.js";
import { brand } from "../core/brand.js";

export async function passwordResetPage() {
  if (S.user) return go("/profil");
  const token = currentRoute().params.get("token") || "";
  token ? resetForm(token) : requestForm();
}

function requestForm() {
  let identifier = "";
  const back = h("a", { href: "#/connexion" }, "← Retour à la connexion");
  const draw = (sent) => mount(app, h("div", { class: "card pad stack" },
    h("h1", { class: "title" }, "Mot de passe oublié"),
    sent
      ? h("div", { class: "stack" },
          h("p", { role: "status" }, "Si un compte correspond à cet identifiant, un lien de réinitialisation a été envoyé si une méthode de contact vérifiée est disponible (validité : 30 minutes)."),
          h("p", { class: "small muted" }, "Si vous ne recevez rien, vérifiez vos coordonnées ou contactez l'équipe " + brand() + "."))
      : h("form", { class: "stack", onSubmit: async (e) => {
          e.preventDefault();
          try { await api("/auth/forgot", { method: "POST", body: { identifier } }); draw(true); } catch (error) { fail(error); }
        } },
          h("p", { class: "small muted" }, "Indiquez l'adresse e-mail ou le numéro de téléphone déjà vérifié par SMS associé à votre compte."),
          field("E-mail ou téléphone vérifié", h("input", { class: "input", type: "text", autocomplete: "username", required: true, value: identifier, onInput: (e) => (identifier = e.target.value) })),
          h("button", { class: "btn btn-primary", type: "submit" }, "Envoyer le lien")),
    h("p", null, back)));
  draw(false);
}

function resetForm(token) {
  const f = { password: "", confirm: "" };
  mount(app, h("div", { class: "card pad stack" },
    h("h1", { class: "title" }, "Nouveau mot de passe"),
    h("form", { class: "stack", onSubmit: async (e) => {
      e.preventDefault();
      if (f.password !== f.confirm) { fail(new Error("Les deux mots de passe ne sont pas identiques.")); return; }
      try {
        await api("/auth/reset", { method: "POST", body: { token, password: f.password } });
        toast("Mot de passe modifié. Connectez-vous avec le nouveau.");
        go("/connexion");
      } catch (error) { fail(error); }
    } },
      passwordField("Nouveau mot de passe (8 caractères au moins)", h("input", { class: "input", type: "password", autocomplete: "new-password", required: true, minlength: "8", onInput: (e) => (f.password = e.target.value) })),
      passwordField("Confirmer le mot de passe", h("input", { class: "input", type: "password", autocomplete: "new-password", required: true, minlength: "8", onInput: (e) => (f.confirm = e.target.value) })),
      h("button", { class: "btn btn-primary", type: "submit" }, "Enregistrer le mot de passe")),
    h("p", { class: "small muted" }, "Pour votre sécurité, vous serez déconnecté de tous vos appareils.")));
}
