// Moteur bilingue (français / anglais) du site IKA SÔ.
// - Le français reste la langue par défaut et la langue de référence des textes écrits dans le code.
// - Chaque texte affiché passe par translateText() : en français il est rendu tel quel, en anglais
//   il est remplacé par sa traduction quand elle existe (sinon le texte d'origine est conservé).
// - Le choix de l'utilisateur est mémorisé dans localStorage (clé « ika_lang ») et appliqué sans
//   rechargement de page : les écrans se redessinent, les textes statiques sont retraduits sur place.
import fr from "./dictionaries/fr.js";
import en from "./dictionaries/en.js";
import generated from "./dictionaries/en.generated.js";
import login from "./dictionaries/en.login.js";
import pub from "./dictionaries/en.public.js";
import extra from "./dictionaries/en.extra.js";
import publication from "./dictionaries/en.publication.js";
import { brand } from "../core/brand.js";

export const STORAGE_KEY = "ika_lang";
export const DEFAULT_LOCALE = "fr";

export const LOCALES = [
  { code: "fr", label: "Français", short: "FR", flag: "🇫🇷", htmlLang: "fr" },
  { code: "en", label: "English", short: "EN", flag: "🇬🇧", htmlLang: "en" },
];

// Dictionnaire anglais complet : les traductions relues à la main (en.js) priment sur celles
// produites automatiquement (en.generated.js) pour une même clé française.
export const DICTIONARIES = { fr, en: { ...generated, ...login, ...pub, ...extra, ...publication, ...en } };

// Attributs dont la valeur est un texte visible (ou lu par un lecteur d'écran) et doit être traduite.
export const TRANSLATED_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"];

const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";

// Table inverse anglais -> français, construite une fois : elle permet de revenir au français
// sans conserver l'état précédent (et de ne jamais traduire deux fois un même texte).
const REVERSE = new Map();
for (const [source, target] of Object.entries(DICTIONARIES.en)) {
  if (typeof target !== "string" || !target) continue;
  if (!REVERSE.has(target)) REVERSE.set(target, source);
}

// Clés contenant des gabarits « ${} » : elles deviennent des expressions régulières pour traduire
// les textes construits dynamiquement (ex. « Messages, 3 non lus »).
// Les gabarits les plus spécifiques passent en premier : sans ce tri, « ${} annonce${} » capterait
// « Publier et gérer vos annonces, Standard : inclus » avant le gabarit exact de cette phrase.
const TEMPLATES = Object.entries(DICTIONARIES.en)
  .filter(([source]) => source.includes("${}"))
  .map(([source, target]) => {
    const parts = source.split("${}").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const literal = source.split("${}").join("").length;
    return { regex: new RegExp(`^${parts.join("(.+?)")}$`), target, literal };
  })
  .sort((a, b) => b.literal - a.literal);

function readStoredLocale() {
  if (!isBrowser) return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return LOCALES.some((locale) => locale.code === stored) ? stored : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

let current = readStoredLocale();
const listeners = new Set();

export function getLocale() {
  return current;
}

export function localeInfo(code = current) {
  return LOCALES.find((locale) => locale.code === code) ?? LOCALES[0];
}

/** Traduit un texte français vers l'anglais (ou l'inverse), sans jamais traduire deux fois. */
export function translateText(text, locale = current) {
  if (typeof text !== "string" || !text) return text;
  if (locale === "fr") return toFrench(text);
  const dictionary = DICTIONARIES.en;
  if (Object.prototype.hasOwnProperty.call(dictionary, text)) return fillBrand(dictionary[text]);
  // Le nom de plateforme est réglable : les clés du dictionnaire portent le jeton {{SITE_NAME}}.
  const name = brand();
  if (name && text.includes(name)) {
    const key = text.split(name).join("{{SITE_NAME}}");
    if (Object.prototype.hasOwnProperty.call(dictionary, key)) return fillBrand(dictionary[key]);
  }
  // Texte déjà en anglais : on le laisse tel quel.
  if (REVERSE.has(text)) return text;
  // Gabarits dynamiques (« Messages, 3 non lus »).
  for (const { regex, target } of TEMPLATES) {
    const match = regex.exec(text);
    if (!match) continue;
    let index = 0;
    // Les parties capturées sont elles-mêmes traduites : « ${}, Standard : inclus » reçoit
    // « Publier et gérer vos annonces » et doit le rendre en anglais.
    return fillBrand(target.replace(/\$\{\}/g, () => translateText(match[++index] ?? "", locale)));
  }
  // Espaces de début / fin conservés (mise en page des libellés).
  const trimmed = text.trim();
  if (trimmed !== text && Object.prototype.hasOwnProperty.call(dictionary, trimmed)) {
    return text.replace(trimmed, fillBrand(dictionary[trimmed]));
  }
  return text;
}

/** Remplace le jeton {{SITE_NAME}} par le nom de plateforme réglé par le Superadmin. */
const fillBrand = (value) => (typeof value === "string" && value.includes("{{SITE_NAME}}") ? value.split("{{SITE_NAME}}").join(brand()) : value);

/** Ramène un texte anglais à sa version française d'origine (utile au retour vers le français). */
export function toFrench(text) {
  if (typeof text !== "string" || !text) return text;
  if (Object.prototype.hasOwnProperty.call(DICTIONARIES.en, text)) return text; // déjà français
  if (REVERSE.has(text)) return REVERSE.get(text);
  for (const { regex, target } of TEMPLATES) {
    const match = regex.exec(text);
    if (!match) continue;
    const source = Object.keys(DICTIONARIES.en).find((key) => DICTIONARIES.en[key] === target);
    if (!source) return text;
    let index = 0;
    return source.replace(/\$\{\}/g, () => match[++index] ?? "");
  }
  return text;
}

/** Change la langue : mémorise le choix, met à jour <html lang> et prévient les abonnés. */
export function setLocale(code) {
  const next = LOCALES.some((locale) => locale.code === code) ? code : DEFAULT_LOCALE;
  if (next === current) return current;
  current = next;
  if (isBrowser) {
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* stockage indisponible */ }
    document.documentElement.lang = localeInfo(next).htmlLang;
  }
  for (const listener of Array.from(listeners)) {
    try { listener(next); } catch { /* un abonné en échec ne bloque pas les autres */ }
  }
  return current;
}

/** Abonnement au changement de langue. Renvoie la fonction de désabonnement. */
export function onLocaleChange(listener) {
  if (typeof listener !== "function") return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Traduit sur place les textes et attributs d'un arbre déjà présent dans la page. */
export function translateDocument(root = isBrowser ? document.body : null) {
  if (!root) return;
  const locale = current;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (node.nodeType === 3) {
      const translated = translateText(node.nodeValue, locale);
      if (translated !== node.nodeValue) node.nodeValue = translated;
      continue;
    }
    if (node.nodeType !== 1) continue;
    for (const attribute of TRANSLATED_ATTRIBUTES) {
      if (!node.hasAttribute(attribute)) continue;
      const value = node.getAttribute(attribute);
      const translated = translateText(value, locale);
      if (translated !== value) node.setAttribute(attribute, translated);
    }
  }
}

// Les textes écrits directement (textContent, innerText, nœuds ajoutés après le montage) ne passent
// pas par h()/mount(). Un observateur les traduit à la volée quand la langue courante est l'anglais.
let observer = null;
let observing = false;
function translateNodeNow(node) {
  if (!node) return;
  if (node.nodeType === 3) {
    const translated = translateText(node.nodeValue);
    if (translated !== node.nodeValue) node.nodeValue = translated;
    return;
  }
  if (node.nodeType !== 1) return;
  for (const attribute of TRANSLATED_ATTRIBUTES) {
    if (!node.hasAttribute?.(attribute)) continue;
    const value = node.getAttribute(attribute);
    const translated = translateText(value);
    if (translated !== value) node.setAttribute(attribute, translated);
  }
  for (const child of Array.from(node.childNodes ?? [])) translateNodeNow(child);
}
function startObserver() {
  if (!isBrowser || observer || typeof MutationObserver === "undefined") return;
  observer = new MutationObserver((records) => {
    if (observing || current !== "en") return;
    observing = true;
    try {
      for (const record of records) {
        if (record.type === "characterData") translateNodeNow(record.target);
        else for (const node of Array.from(record.addedNodes ?? [])) translateNodeNow(node);
      }
    } finally { observing = false; }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
}

// Point d'entrée public pour les scripts qui ne sont pas des modules (vérifications, outils).
if (isBrowser) {
  window.IKA_I18N = {
    LOCALES,
    getLang: getLocale,
    setLang: setLocale,
    translateText,
    toFrench,
    translateDocument,
    onLocaleChange,
  };
  if (document.documentElement) document.documentElement.lang = localeInfo(current).htmlLang;
  startObserver();
}

export default { LOCALES, STORAGE_KEY, DEFAULT_LOCALE, getLocale, setLocale, localeInfo, translateText, toFrench, onLocaleChange, translateDocument };
