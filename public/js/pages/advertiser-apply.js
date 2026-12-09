import { api, fail, h, mount, readProofFile, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";
import { getAgencyApplicationState } from "/js/agency-application-state.js";
import { icon } from "/js/icons.js";

if (!document.querySelector('link[href="/css/annonceur-form.css"]')) {
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/annonceur-form.css"; document.head.append(l);
}

export async function advertiserApplyPage() {
  if (needLogin()) return;
  const params = new URLSearchParams(location.hash.split("?")[1] || "");
  const type = params.get("type") === "agence" ? "AGENCE" : "PARTICULIER";
  const mine = await api("/me/advertiser-applications").catch(() => []);
  const { pending, verified: verifiedAgency } = getAgencyApplicationState(mine);

  const STATUS = { PENDING: "en attente d'examen", UNDER_REVIEW: "en cours d'examen", ADDITIONAL_INFO_REQUIRED: "informations complémentaires demandées" };
  // Demande déjà envoyée : on peut y joindre une pièce (utile quand l'équipe demande des informations).
  const openRequest = (a) => h("div", { class: "card pad stack" },
    h("p", { class: "notice" }, a.status === "APPROVED"
      ? "Votre demande Agence est approuvée ; le statut Agence reste en attente tant que le RCCM n'est pas accepté."
      : `Vous avez déjà une demande en cours (${STATUS[a.status] || a.status}).`),
    a.type === "AGENCE" ? h("p", { class: "notice" }, "Agence — En attente de vérification. Statut RCCM : " + (a.agency_proof_status === "ACCEPTED" ? "accepté" : a.agency_proof_status === "PENDING" ? "en attente" : a.agency_proof_status === "REFUSED" ? "refusé" : "non accepté") + (a.status === "APPROVED" ? ". La demande est approuvée, mais les fonctions professionnelles restent bloquées jusqu'à l'acceptation du RCCM." : ". Les fonctions professionnelles restent bloquées jusqu'à l'acceptation du RCCM et l'approbation de la demande.")) : null,
    (a.messages ?? []).length ? h("div", { class: "stack", "aria-label": "Échanges avec l'équipe" }, a.messages.map((m) => h("p", { class: m.side === "STAFF" ? "notice" : "small" }, h("strong", null, m.side === "STAFF" ? "L'équipe : " : "Vous : "), m.body, h("small", { class: "muted" }, ` · ${new Date(m.at).toLocaleString("fr-FR")}`)))) : (a.status === "ADDITIONAL_INFO_REQUIRED" && a.admin_note ? h("p", null, `Message de l'équipe : ${a.admin_note}`) : null),
    a.status === "ADDITIONAL_INFO_REQUIRED" ? (() => {
      const box = h("textarea", { class: "input", rows: "4", maxlength: "1000", "aria-label": "Votre réponse à l'équipe", placeholder: "Votre réponse à la demande d'informations…" });
      return h("div", { class: "stack" }, box, h("button", { class: "btn btn-primary", type: "button", onClick: async () => {
        try { await api(`/me/advertiser-applications/${encodeURIComponent(a.id)}/reply`, { method: "POST", body: { message: box.value.trim() } }); toast("Réponse envoyée à l'équipe."); location.reload(); } catch (error) { fail(error); }
      } }, "Envoyer ma réponse"));
    })() : null,
    h("p", { class: "small muted" }, `Pièces jointes : ${a.documents_count ?? 0} sur 5. Les pièces complémentaires sont facultatives ; le RCCM reste obligatoire pour activer un compte Agence.`),
    h("label", { class: "btn" }, "Ajouter une pièce (photo ou PDF, 700 Ko au plus)", h("input", { class: "sr-only", type: "file", accept: "image/*,application/pdf", "aria-label": "Ajouter une pièce à la demande", onChange: async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await api(`/me/advertiser-applications/${encodeURIComponent(a.id)}/documents`, { method: "POST", body: { label: "AUTRE", fileData: await readProofFile(file) } });
        toast("Pièce ajoutée à votre demande.");
        location.reload();
      } catch (error) { fail(error); }
    } }),
    // Agence : le RCCM peut être (re)envoyé après le dépôt ; il suit le circuit de certification d'agence (contrôle par l'équipe).
    a.type === "AGENCE" ? h("label", { class: "btn" }, "Envoyer le RCCM de l'agence (photo ou PDF, 700 Ko au plus)", h("input", { class: "sr-only", type: "file", accept: "image/*,application/pdf", "aria-label": "Envoyer le RCCM de l'agence", onChange: async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await api("/me/proofs", { method: "POST", body: { kind: "AGENCE", fileData: await readProofFile(file) } });
        toast("RCCM envoyé : l'équipe le contrôlera. Le badge « Agence vérifiée » n'est donné qu'après ce contrôle.");
      } catch (error) { fail(error); }
    } })) : null));

  // Toutes les pièces sont facultatives, pour les particuliers comme pour les agences.
  const optionalDocs = [
    ["doc_identity", "PIECE_IDENTITE", "Pièce d'identité"],
    ["doc_other", "AUTRE", type === "AGENCE" ? "Autre justificatif" : "Registre de commerce / justificatif"],
  ];
  const PROMPT = "Glisser-déposer ou parcourir votre fichier";
  // Zone de dépôt : le nom du fichier choisi remplace l'invite ; le champ reste un <input type="file"> du même nom (lu à l'envoi).
  const fileField = (name, text, hint, glyph = "upload") => {
    const main = h("span", { class: "af-upload-main" }, PROMPT);
    return h("div", { class: "af-field" },
      h("span", { class: "af-label" }, text, h("span", { class: "af-hint" }, hint)),
      h("label", { class: "af-upload" },
        h("input", { name, type: "file", accept: "image/*,application/pdf", "aria-label": text, onChange: (e) => { main.textContent = e.target.files?.[0]?.name || PROMPT; } }),
        icon(glyph), main, h("span", { class: "af-upload-tag" }, icon("plus"), "Joindre")));
  };
  const textField = (label, glyph, name, attrs = {}, full = false) => h("div", { class: `af-field${full ? " af-full" : ""}` },
    h("label", { class: "af-label", for: `af-${name}` }, icon(glyph), label),
    h("input", { class: "af-input", id: `af-${name}`, name, ...attrs }));

  const form = h("form", { class: "af-card", onSubmit: async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      // Lire les fichiers avant l'envoi : un fichier illisible ou trop lourd est signalé tout de suite, sans demande à moitié créée.
      const read = async (file) => (file && file.size ? readProofFile(file) : null);
      const rccm = type === "AGENCE" ? await read(f.get("rccm")) : null;
      const extra = [];
      for (const [name, label] of optionalDocs) { const data = await read(f.get(name)); if (data) extra.push({ label, fileData: data }); }
      const created = await api("/me/advertiser-applications", { method: "POST", body: {
        type,
        fullName: f.get("fullName"),
        phone: f.get("phone"),
        city: f.get("city"),
        description: f.get("description"),
        agencyName: f.get("agencyName"),
        displayRole: type === "AGENCE" ? "Agence immobilière" : "Propriétaire direct",
      } });
      const failed = [];
      if (rccm) {
        // Même circuit que la certification d'agence : contrôle par l'équipe, badge « Agence vérifiée » seulement après acceptation.
        try { await api("/me/proofs", { method: "POST", body: { kind: "AGENCE", fileData: rccm } }); } catch (error) { failed.push(error.message); }
      }
      for (const doc of extra) {
        try { await api(`/me/advertiser-applications/${encodeURIComponent(created.id)}/documents`, { method: "POST", body: doc }); } catch (error) { failed.push(error.message); }
      }
      if (failed.length) toast(`Demande envoyée, mais une pièce n'a pas été reçue : ${failed[0]} Vous pourrez la renvoyer à la demande de l'équipe.`, true);
      else toast("Demande envoyée. Vous serez notifié de la décision.");
      location.hash = "#/profil";
    } catch (error) { fail(error); }
  } },
    h("div", { class: "af-card-head" },
      h("div", { class: "af-card-title" },
        h("h2", null, type === "AGENCE" ? "Demande pour une agence immobilière" : "Devenir annonceur particulier (gratuit)"),
        h("span", { class: "af-badge" }, type === "AGENCE" ? "Compte Agence" : "Particulier • Gratuit")),
      h("span", { class: "af-official" }, icon("info"), "Formulaire officiel")),
    h("div", { class: "af-body" },
      h("div", { class: "af-grid" },
        textField(type === "AGENCE" ? "Nom complet du demandeur" : "Nom complet", "user", "fullName", { required: true, type: "text", placeholder: "Ex. Mamadou Traoré" }),
        textField("Téléphone", "phone", "phone", { required: true, type: "tel", placeholder: "+223 70 00 00 00" }),
        textField("Ville / commune", "pin", "city", { type: "text", placeholder: "Ex. Bamako, Commune IV" }, type !== "AGENCE"),
        type === "AGENCE" ? textField("Nom de l'agence", "building", "agencyName", { required: true, type: "text", placeholder: "Ex. Agence Immobilière du Mali" }) : null,
        h("div", { class: "af-field af-full" },
          h("label", { class: "af-label", for: "af-description" }, icon("file"), type === "AGENCE" ? "Description de l'activité de l'agence" : "Description de votre activité"),
          h("textarea", { class: "af-input", id: "af-description", name: "description", rows: 4, placeholder: type === "AGENCE" ? "Présentez brièvement les activités, spécialités et types de biens gérés par votre agence…" : "Présentez brièvement les types de biens que vous proposez (terrains, maisons, locations...)" })),
        type === "AGENCE" ? h("div", { class: "af-full" }, fileField("rccm", "Registre de commerce (RCCM)", "Requis pour validation de l'agence • Photo ou PDF, 700 Ko max", "file")) : null,
        ...optionalDocs.map(([name, , text]) => fileField(name, text, "facultatif • Photo ou PDF, 700 Ko max"))),
      h("p", { class: "af-note" }, icon("info"), type === "AGENCE"
        ? "Le RCCM est nécessaire pour valider le compte Agence. Après son acceptation par un administrateur habilité, la demande d’agence pourra être approuvée. Les fonctionnalités professionnelles restent indisponibles jusque-là."
        : "Aucune pièce n'est obligatoire : vous pouvez en joindre pour accélérer la vérification de votre profil. L'équipe peut en demander d'autres si nécessaire."),
      h("div", { class: "af-footer" },
        h("button", { class: "af-submit", type: "submit" }, icon("check"), "Envoyer la demande"),
        h("span", { class: "af-reassure" }, icon("check"), "Examen rapide par l'équipe"))));

  // Pièces conservées après décision : une année, renouvelable par le titulaire.
  const kept = mine.filter((a) => (a.documents_count ?? 0) > 0 && a.documents_expire_at && ["APPROVED", "REJECTED"].includes(a.status));
  const keptNotice = (a) => h("div", { class: "card pad stack" },
    h("p", { class: "small" }, `Vos ${a.documents_count} pièce(s) jointe(s) sont conservées jusqu'au ${new Date(a.documents_expire_at).toLocaleDateString("fr-FR")}, puis supprimées. Seule la décision est gardée.`),
    h("button", { class: "btn btn-small", type: "button", onClick: async () => {
      try { await api(`/me/advertiser-applications/${encodeURIComponent(a.id)}/documents/renew`, { method: "POST" }); toast("Conservation prolongée d'une année."); location.reload(); } catch (error) { fail(error); }
    } }, "Conserver une année de plus"));

  mount(app,
    h("div", { class: "af-head" }, h("p", { class: "rx-kicker" }, "Espace professionnel"), h("h1", { class: "title" }, "Devenir annonceur")),
    pending ? openRequest(pending) : verifiedAgency
      ? h("div", { class: "card pad stack" }, h("p", { class: "notice" }, "Agence vérifiée : votre demande est approuvée et le RCCM a été accepté par un administrateur habilité."))
      : form,
    ...kept.map(keptNotice));
}
