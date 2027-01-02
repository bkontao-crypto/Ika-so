// Contacts centralisés : réglages (Superadmin), boîte commune des comptes désignés, demandes de visite, contact par annonce.
// Le contrôle d'accès est fait par le serveur à chaque appel : ici on affiche ce qu'il accepte et ses messages d'erreur.
import { act, api, confirmDialog, dateTime, empty, fail, formDialog, h, openDrawer, panel, pill, statusPill, table, toast } from "./ui.js";
import { mini, minis, page } from "./v-modules.js";
import { brand } from "../core/brand.js";

// Le nom du site vient des réglages (brand()), lu à l'affichage : jamais écrit en dur.
const modes = () => [["CENTRAL", `B · Coordonnées centralisées de ${brand()}`], ["OWNER", "A · Contact du propriétaire"], ["CUSTOM", "C · Contact personnalisé de l'annonce"]];
const modeLabel = (m) => Object.fromEntries(modes())[m] ?? m;
const attempt = async (fn) => { try { return { value: await fn() }; } catch (error) { if (error?.stale) throw error; return { error: error?.message || "Indisponible." }; } };
const field = (label, input, hint) => h("label", { class: "field" }, label, input, hint ? h("div", { class: "hint" }, hint) : null);

function settingsPanel(settings, reload) {
  const enabled = h("input", { type: "checkbox", checked: settings.enabled });
  const cats = Object.fromEntries(settings.categoryKeys.map((k) => [k, h("input", { type: "checkbox", checked: settings.categories[k] })]));
  const mode = h("select", { class: "input" }, modes().map(([value, label]) => h("option", { value, selected: settings.defaultMode === value }, label)));
  const phone = h("input", { class: "input", type: "text", value: settings.central.phone, placeholder: "+223 70 00 00 00", maxlength: 30 });
  const whatsapp = h("input", { class: "input", type: "text", value: settings.central.whatsapp, placeholder: "Facultatif : sinon le téléphone sert aussi à WhatsApp", maxlength: 30 });
  const recipients = h("input", { class: "input", type: "text", value: settings.recipients.join(", "), placeholder: "Identifiants des comptes Superadmin ou Admin, séparés par des virgules" });
  const save = async () => {
    const body = {
      enabled: enabled.checked,
      categories: Object.fromEntries(settings.categoryKeys.map((k) => [k, cats[k].checked])),
      defaultMode: mode.value,
      central: { phone: phone.value.trim(), whatsapp: whatsapp.value.trim() },
      recipients: recipients.value.split(/[\s,;]+/).filter(Boolean),
    };
    const ok = await confirmDialog("Enregistrer la gestion centralisée des contacts ?",
      body.enabled ? `Les contacts des catégories cochées passeront par ${brand()}. Le changement est inscrit au journal.` : "Interrupteur général éteint : tous les contacts restent chez les propriétaires. Le changement est inscrit au journal.", "Enregistrer");
    if (ok) act(() => api("/contact-central", { method: "PUT", body }), "Réglage enregistré.", reload);
  };
  return panel("Réglages", "Tout est désactivé par défaut. Éteint ou illisible : chaque annonceur reste joint directement.",
    h("div", { class: "stack" },
      h("label", { class: "row" }, enabled, h("b", null, "Interrupteur général : centraliser les contacts")),
      h("div", { class: "stack" }, h("b", null, "Catégories de comptes concernées"),
        ...settings.categoryKeys.map((k) => h("label", { class: "row" }, cats[k], settings.categoryLabels[k] ?? k)),
        h("p", { class: "muted small" }, "Si un propriétaire cumule plusieurs catégories, la plus haute décide : Premium, puis Agence, puis Annonceur, puis Standard.")),
      field("Mode par défaut des catégories cochées", mode),
      field(`Téléphone de ${brand()}`, phone, "Format international. Obligatoire pour activer une catégorie en mode centralisé."),
      field(`WhatsApp de ${brand()}`, whatsapp),
      field("Boîte commune : comptes désignés", recipients, "Superadmin ou Admin actifs. Sans désignation, les Superadmin actifs reçoivent les demandes. Jamais le propriétaire."),
      h("div", null, h("button", { class: "btn primary", type: "button", onClick: save }, "Enregistrer"))));
}

async function openThread(id, reload) {
  const d = await attempt(() => api(`/contact-central/inbox/${encodeURIComponent(id)}`));
  if (d.error) return fail(new Error(d.error));
  const t = d.value;
  const box = h("textarea", { class: "input", rows: 3, maxlength: 1000, placeholder: `Votre réponse au nom de ${brand()}` });
  const send = async () => {
    const text = box.value.trim();
    if (text.length < 2) return toast("Écrivez un message.", true);
    try { await api(`/contact-central/inbox/${encodeURIComponent(id)}/reply`, { method: "POST", body: { body: text } }); toast("Réponse envoyée."); openThread(id, reload); reload?.(); } catch (e) { fail(e); }
  };
  openDrawer(t.title || "Conversation",
    h("div", { class: "stack" },
      ...t.messages.map((m) => h("div", { class: "card panel" },
        h("div", { class: "row" }, h("b", null, m.fromVisitor ? "Visiteur" : `Réponse de ${m.author || "l'équipe"}`), h("small", { class: "muted" }, dateTime(m.createdAt))),
        h("p", null, m.body))),
      t.messages.length ? null : empty("Aucun message."),
      box, h("div", null, h("button", { class: "btn primary", type: "button", onClick: send }, "Envoyer"))));
}

function inboxPanel(inbox, reload) {
  if (inbox.error) return panel("Boîte commune", "Conversations des contacts centralisés.", h("p", { class: "note warn" }, inbox.error));
  const rows = inbox.value;
  return panel("Boîte commune", "Les messages des annonces couvertes arrivent ici, partagés entre les comptes désignés. Le propriétaire ne les voit pas.",
    table([
      { label: "Annonce", render: (r) => h("span", null, r.unread ? pill("warn", "Non lu") : null, " ", r.title) },
      { label: "Visiteur", key: "visitorName" }, { label: "Propriétaire", key: "ownerName" },
      { label: "Dernier message", render: (r) => (r.lastBody ? String(r.lastBody).slice(0, 80) : "—") },
      { label: "Date", render: (r) => dateTime(r.lastMessageAt) },
      { label: "", render: (r) => h("button", { class: "btn sm", type: "button", onClick: () => openThread(r.id, reload) }, "Ouvrir") },
    ], rows, { emptyText: "Aucune conversation centralisée." }));
}

function visitsPanel(visits, reload) {
  if (visits.error) return panel("Demandes de visite", "Demandes centralisées.", h("p", { class: "note warn" }, visits.error));
  const answer = async (r, accept) => {
    const out = await formDialog(accept ? "Accepter la visite" : "Refuser la visite",
      [{ name: "note", label: accept ? "Message au demandeur (facultatif)" : "Motif du refus ou autre date proposée", type: "textarea", required: !accept, min: accept ? 0 : 3, max: 300 }], { submit: accept ? "Accepter" : "Refuser" });
    if (out) act(() => api(`/contact-central/visits/${encodeURIComponent(r.id)}/answer`, { method: "POST", body: { accept, note: out.note } }), accept ? "Visite acceptée." : "Visite refusée.", reload);
  };
  return panel("Demandes de visite", "Même règle que la messagerie : la demande part à la boîte commune, jamais au propriétaire.",
    table([
      { label: "Annonce", key: "title" }, { label: "Demandeur", key: "requesterName" },
      { label: "Date proposée", render: (r) => dateTime(r.proposedAt) }, { label: "Note", render: (r) => r.note || "—" },
      { label: "Statut", render: (r) => statusPill(r.status) },
      { label: "", render: (r) => (r.status === "PENDING" ? h("div", { class: "row" },
        h("button", { class: "btn sm primary", type: "button", onClick: () => answer(r, true) }, "Accepter"),
        h("button", { class: "btn sm", type: "button", onClick: () => answer(r, false) }, "Refuser")) : null) },
    ], visits.value, { emptyText: "Aucune demande de visite centralisée." }));
}

function listingPanel() {
  const input = h("input", { class: "input", type: "text", placeholder: "Identifiant de l'annonce", maxlength: 80 });
  const out = h("div", { class: "stack" });
  const load = async () => {
    const id = input.value.trim();
    if (!id) return toast("Saisissez l'identifiant d'une annonce.", true);
    const r = await attempt(() => api(`/contact-central/listings/${encodeURIComponent(id)}`));
    if (r.error) { out.replaceChildren(h("p", { class: "note warn" }, r.error)); return; }
    const d = r.value;
    const edit = async () => {
      const f = await formDialog("Contact de l'annonce", [
        { name: "mode", label: "Mode", type: "select", options: [{ value: "", label: "Règle par défaut de la catégorie" }, ...modes().map(([value, label]) => ({ value, label }))], value: d.mode ?? "" },
        { name: "customPhone", label: "Téléphone personnalisé (mode C)", value: d.customPhone ?? "", hint: "Format international, obligatoire en mode C." },
        { name: "customWhatsapp", label: "WhatsApp personnalisé (mode C, facultatif)", value: d.customWhatsapp ?? "" },
      ], { submit: "Enregistrer" });
      if (!f) return;
      try { await api(`/contact-central/listings/${encodeURIComponent(id)}`, { method: "PUT", body: f }); toast("Contact de l'annonce enregistré."); load(); } catch (e) { fail(e); }
    };
    out.replaceChildren(
      h("div", { class: "row" }, h("b", null, d.title), pill("neutral", d.mode ? modeLabel(d.mode) : "Règle par défaut")),
      h("p", { class: "muted small" }, d.effective.active ? `Effectif : ${modeLabel(d.effective.mode)} · catégorie ${d.effective.category ?? "?"} · messagerie vers ${d.effective.routing === "CENTRAL" ? "la boîte commune" : "le propriétaire"}.` : "Centralisation inactive pour cette annonce : le propriétaire est joint directement."),
      h("div", null, h("button", { class: "btn", type: "button", onClick: edit }, "Modifier le contact de cette annonce")));
  };
  return panel("Contact d'une annonce", "Mode A, B ou C pour une annonce précise. Réservé au Superadmin et aux admins de la boîte commune ; chaque changement est journalisé.",
    h("div", { class: "stack" }, field("Annonce", input), h("div", null, h("button", { class: "btn", type: "button", onClick: load }, "Charger")), out));
}

export const contactsCentralView = (ctx) => page(ctx, {
  eyebrow: "CLIENTS & CROISSANCE", title: "Contacts centralisés",
  desc: `Faire passer les contacts de certaines catégories par ${brand()} plutôt que par les propriétaires. Désactivé par défaut.`,
  load: async () => {
    const [settings, inbox, visits] = await Promise.all([ctx.isSuperadmin() ? attempt(() => api("/contact-central")) : {}, attempt(() => api("/contact-central/inbox")), attempt(() => api("/contact-central/visits"))]);
    return { settings, inbox, visits };
  },
  build(d, reload) {
    const s = d.settings.value;
    const unread = d.inbox.value ? d.inbox.value.filter((t) => t.unread).length : 0;
    const pending = d.visits.value ? d.visits.value.filter((v) => v.status === "PENDING").length : 0;
    return h("div", { class: "stack" },
      minis(ctx.isSuperadmin() ? mini("Centralisation", s ? (s.enabled ? "Activée" : "Désactivée") : "—") : null, mini("Conversations non lues", String(unread)), mini("Visites en attente", String(pending))),
      s ? settingsPanel(s, reload) : panel("Réglages", null, h("p", { class: "note warn" }, ctx.isSuperadmin() ? d.settings.error : "Réservés au Superadmin.")),
      inboxPanel(d.inbox, reload), visitsPanel(d.visits, reload), listingPanel());
  },
});
