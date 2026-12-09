// L'écran de connexion / inscription doit être entièrement traduit en anglais (textes fixes et gabarits).
import test from "node:test";
import assert from "node:assert/strict";
import { translateText } from "../public/js/i18n/index.js";

test("textes de l'écran de connexion traduits en anglais", () => {
  const cas = {
    "Annonces vérifiées et relues avant publication": "Listings verified and reviewed before publication",
    "Continuer avec Google": "Continue with Google",
    "Me connecter": "Sign in",
    "Particulier": "Individual",
    "Obligatoire": "Required",
    "Connexion chiffrée SSL": "SSL-encrypted connection",
    "Bienvenue sur IKA SO IMMOBILIER": "Welcome to IKA SO IMMOBILIER",
    "Rejoignez IKA SO IMMOBILIER": "Join IKA SO IMMOBILIER",
  };
  for (const [fr, en] of Object.entries(cas)) {
    assert.equal(translateText(fr, "en"), en, fr);
  }
});
