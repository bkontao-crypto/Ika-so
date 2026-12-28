// Fiche de visite remplie sur place par un agent (téléphone). Les droits sont vérifiés par le serveur.
import { api, compressPhoto, fail, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";

export async function visiteTerrainPage(id) {
  if (needLogin()) return;
  const sheet = await api(`/staff/inspections/${encodeURIComponent(id)}`);
  if (sheet.status !== "REQUESTED") return mount(app, h("p", { class: "notice" }, "Cette fiche a déjà été envoyée ou la demande est close."));
  const form = { exists: false, addressOk: false, descriptionOk: false, water: null, electricity: null, comment: "", latitude: null, longitude: null };
  const photos = [];
  const strip = h("div", { class: "photo-strip" });
  const drawPhotos = () => mount(strip, photos.map((url, i) => h("figure", null, h("img", { src: url, alt: `Photo ${i + 1}` }),
    h("button", { type: "button", onClick: () => { photos.splice(i, 1); drawPhotos(); } }, "Retirer"))));
  const check = (key, label) => h("label", { class: "pub-radio" }, h("input", { type: "checkbox", onChange: (e) => { form[key] = e.target.checked; } }), h("span", null, label));
  const choice = (key, label) => h("label", { class: "field" }, h("span", null, label),
    h("select", { class: "input", onChange: (e) => { form[key] = e.target.value === "" ? null : e.target.value === "1"; } },
      h("option", { value: "" }, "Non constaté"), h("option", { value: "1" }, "Oui"), h("option", { value: "0" }, "Non")));
  const where = h("p", { class: "small muted" }, "Position non relevée.");
  mount(app, h("section", { class: "stack" },
    h("h1", { class: "title" }, "Fiche de visite"),
    h("p", null, h("a", { href: `#/annonce/${encodeURIComponent(sheet.listingId)}` }, sheet.title), ` · ${sheet.category} · ${sheet.neighborhood}, ${sheet.city} · ${sheet.surfaceLabel}`),
    check("exists", "Le bien existe et je l'ai vu"),
    check("addressOk", "Le quartier indiqué est le bon"),
    check("descriptionOk", "La description et les photos correspondent"),
    choice("water", "Eau"), choice("electricity", "Électricité"),
    h("button", { class: "btn", type: "button", onClick: () => {
      if (!navigator.geolocation) return toast("Position indisponible sur cet appareil.", true);
      navigator.geolocation.getCurrentPosition(
        (p) => { form.latitude = p.coords.latitude; form.longitude = p.coords.longitude; where.textContent = `Position relevée (précision ${Math.round(p.coords.accuracy)} m).`; },
        () => toast("Position refusée ou introuvable.", true), { enableHighAccuracy: true, timeout: 20_000 });
    } }, "Relever ma position"), where,
    h("label", { class: "field" }, h("span", null, "Photos prises sur place (1 à 6)"),
      h("input", { type: "file", accept: "image/*", capture: "environment", multiple: true, onChange: async (e) => {
        for (const file of [...e.target.files]) {
          if (photos.length >= 6) { toast("6 photos au maximum.", true); break; }
          try { photos.push(await compressPhoto(file)); } catch (error) { fail(error); }
        }
        e.target.value = ""; drawPhotos();
      } })),
    strip,
    h("label", { class: "field" }, h("span", null, "Remarques (visibles sur l'annonce si la visite est validée)"),
      h("textarea", { class: "input", rows: "3", maxlength: "600", onInput: (e) => { form.comment = e.target.value; } })),
    h("button", { class: "btn btn-primary", type: "button", onClick: async (e) => {
      if (!photos.length) return toast("Ajoutez au moins une photo.", true);
      const button = e.currentTarget; button.disabled = true;
      try { await api(`/staff/inspections/${encodeURIComponent(id)}/report`, { method: "POST", body: { ...form, photos } }); mount(app, h("p", { class: "notice" }, "Rapport envoyé. Il attend la validation.")); } catch (error) { fail(error); button.disabled = false; }
    } }, "Envoyer le rapport")));
}
