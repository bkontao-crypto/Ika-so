import { h } from "/js/dom.js";
import { LOCALES, getLocale, localeInfo, onLocaleChange, setLocale } from "/js/i18n/index.js";
import { icon } from "/js/icons.js";

export function languageButton({ className = "ika-auth-language", title = null, onClick = null } = {}) {
  const button = h("button", {
    class: className,
    type: "button",
    "data-trigger": "language",
    "data-lang-trigger": getLocale(),
    "aria-haspopup": "menu",
    "aria-expanded": "false",
    "aria-label": "Sélecteur de langue",
    title: title != null ? title : "Sélecteur de langue",
  }, localeInfo().short, icon("chevron-down"));

  if (typeof onClick === "function") button.addEventListener("click", onClick);
  button.disposeLocale = onLocaleChange(() => {
    button.firstChild.nodeValue = localeInfo().short;
    button.setAttribute("data-lang-trigger", getLocale());
  });
  return button;
}

export function languageMenu({ className = "ika-auth-popover", onPick = null } = {}) {
  const menu = h("div", { class: className, role: "menu", "data-panel": "language", hidden: true });
  const paint = () => {
    menu.replaceChildren(...LOCALES.map((locale) => h("button", {
      type: "button",
      role: "menuitem",
      class: locale.code === getLocale() ? "is-current" : null,
      "aria-current": locale.code === getLocale() ? "true" : null,
      onClick: () => {
        setLocale(locale.code);
        if (onPick != null) onPick();
      },
    }, `${locale.flag} ${locale.label}${locale.code === getLocale() ? " · sélectionné" : ""}`)));
  };
  paint();
  menu.disposeLocale = onLocaleChange(paint);
  return menu;
}

export function languageSwitcher({ className = "ika-auth-language" } = {}) {
  const anchor = h("div", { class: "ika-auth-menu-anchor ika-auth-lang-anchor" });
  const menu = languageMenu({
    onPick: () => {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
    },
  });
  const button = languageButton({ className });
  button.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  });

  const onDocumentClick = (event) => {
    if (event.target?.closest?.(".ika-auth-lang-anchor")) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  };
  document.addEventListener("click", onDocumentClick);
  anchor.append(button, menu);

  // Appelé par chrome.js avant chaque remplacement du bloc d'actions.
  anchor.dispose = () => {
    button.disposeLocale?.();
    menu.disposeLocale?.();
    document.removeEventListener("click", onDocumentClick);
  };
  return anchor;
}
