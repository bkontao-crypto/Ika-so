// Registre canonique et moteur de dépendances : contrôles SANS base.
// Vérifie qu'aucune régression silencieuse ne peut introduire de cycle, de doublon ou
// d'ambiguïté obligatoire/facultatif dans le registre d'activation.
import test from "node:test";
import assert from "node:assert/strict";

import {
  CAPABILITIES, FAMILIES, REGISTRY_VERSION, REQUIREMENT_KIND,
  capability, dependencyClosure, optionalDependencies, requiredDependencies, validateRegistry,
} from "../server/lib/capabilities.js";

test("Registre des capacités : structure, unicité et aucune dépendance circulaire", () => {
  assert.deepEqual(validateRegistry(), [], "le registre doit être cohérent");
  assert.ok(REGISTRY_VERSION >= 1);
  const ids = CAPABILITIES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "identifiants uniques");
  for (const cap of CAPABILITIES) {
    assert.ok(FAMILIES.includes(cap.family), `${cap.id} : famille valide`);
    assert.ok(cap.label && cap.description, `${cap.id} : libellé et description`);
    assert.ok(cap.sourceOfTruth, `${cap.id} : source de vérité identifiée`);
    assert.ok(["central", "#/"].some((p) => String(cap.command).startsWith(p)), `${cap.id} : commande canonique`);
    // Une commande hors centre doit toujours désigner son écran officiel.
    if (cap.command !== "central") assert.match(cap.screen, /^#\//, `${cap.id} : écran officiel obligatoire`);
  }
  // Les six familles restent exactement celles de TASK-021.
  assert.deepEqual([...FAMILIES], [
    "Comptes et accès", "Annonces et communauté", "Services et notifications",
    "Vérification et confiance", "Finances et offres", "Pilotage et sécurité",
  ]);
});

test("Chaque capacité est classée : activation, dépendance, option ou protection", () => {
  for (const cap of CAPABILITIES) {
    const kinds = new Set((cap.requirements ?? []).map((r) => r.kind));
    for (const kind of kinds) {
      assert.ok(Object.values(REQUIREMENT_KIND).includes(kind), `${cap.id} : classification connue`);
    }
  }
});

test("Dépendances : un lien obligatoire est enregistré des deux côtés du calcul", () => {
  // « Liens vidéo » exige Découvrir.
  assert.deepEqual(requiredDependencies("videoLinks").map((r) => r.capability), ["discover"]);
  assert.deepEqual(dependencyClosure("videoLinks").order, ["discover"]);

  // Une option facultative n'entre jamais dans l'ordre d'activation obligatoire.
  assert.ok(optionalDependencies("premium").some((r) => r.capability === "onlinePayment"));
  assert.deepEqual(dependencyClosure("premium").order, [], "le paiement en ligne reste facultatif");

  // Aucune capacité autonome ne dépend d'une autre sans justification.
  assert.deepEqual(dependencyClosure("comments").order, []);
  assert.deepEqual(dependencyClosure("messaging").order, []);
});

test("Options facultatives : elles ne bloquent jamais le service de base", () => {
  for (const id of ["messaging", "crm", "premium", "starBadge", "alerts"]) {
    const required = requiredDependencies(id).filter((r) => r.capability);
    const optional = optionalDependencies(id).filter((r) => r.capability);
    for (const opt of optional) {
      assert.ok(!required.some((r) => r.capability === opt.capability),
        `${id} : « ${opt.capability} » ne peut pas être à la fois obligatoire et facultatif`);
    }
  }
});

test("Protections : elles ne sont jamais présentées comme une dépendance activable", () => {
  for (const cap of CAPABILITIES) {
    for (const prot of (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.PROTECTION)) {
      assert.equal(prot.capability ?? null, null, `${cap.id} : une protection n'est pas une capacité`);
    }
  }
});

test("Registre : chaque capacité a un contrat de contrôles exécutables", () => {
  for (const cap of CAPABILITIES) {
    assert.ok(Array.isArray(cap.checks) && cap.checks.length > 0, `${cap.id} : contrôles déclarés`);
  }
  // Aucune capacité ne doit prétendre « prêt » sans contrôle.
  assert.ok(!capability("inconnue"));
});
