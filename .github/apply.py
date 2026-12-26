import subprocess as sp
def sh(c): sp.run(c, shell=True, check=True)
def sub(p, a, b, n=1):
    s = open(p, encoding="utf-8").read()
    assert s.count(a) == n, (p, a, s.count(a))
    open(p, "w", encoding="utf-8").write(s.replace(a, b))
sh("git fetch -q origin feature/contacts-centralises feat/compte-acces-et-etat-pro-2026-12-11")
C, A = "origin/feature/contacts-centralises", "origin/feat/compte-acces-et-etat-pro-2026-12-11"

# 1. Confidentialité des visites centralisées
p = "server/services/visit-planning.js"
sub(p, "v.proposed_at, l.title from", "v.proposed_at, v.central, l.title from")
sub(p, "if (v.owner_id !== userId && v.requester_id !== userId) throw", "if (!(v.owner_id === userId && !v.central) && v.requester_id !== userId) throw")
sub(p, "where v.owner_id = $1 or v.requester_id = $1 order", "where (v.owner_id = $1 and v.central is not true) or v.requester_id = $1 order")
sub(p, 'reporte une visite.");\n', 'reporte une visite.");\n      if (v.central) throw notFound("Demande introuvable.");\n')
sub(p, "      await notify(v.owner_id,", "      if (!v.central) await notify(v.owner_id,")
p = "server/services/engagement.js"
sub(p, "where owner_id = $1 and status = 'PENDING') as visits", "where owner_id = $1 and central is not true and status = 'PENDING') as visits")
sub(p, "where v.owner_id = $1 or v.requester_id = $1 order", "where (v.owner_id = $1 and v.central is not true) or v.requester_id = $1 order")
sub(p, "v.proposed_at, l.title from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.id = $1\", [String(id)]);\n      const v = rows[0];\n      if (!v) throw", "v.proposed_at, v.central, l.title from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.id = $1\", [String(id)]);\n      const v = rows[0];\n      if (!v || (v.central && v.owner_id === userId)) throw")
p = "server/services/advertiser-center.js"
sub(p, "where v.owner_id = $1 and v.created_at::date", "where v.owner_id = $1 and v.central is not true and v.created_at::date")
sub(p, "where v.owner_id = $1) as visits", "where v.owner_id = $1 and v.central is not true) as visits", 2)
sub(p, "where v.owner_id = $1 and v.status = 'PENDING')", "where v.owner_id = $1 and v.central is not true and v.status = 'PENDING')")
sub(p, "where v.listing_id = l.id and v.created_at", "where v.listing_id = l.id and v.central is not true and v.created_at")
sub(p, "where v.owner_id = $1 order by v.created_at desc limit 3", "where v.owner_id = $1 and v.central is not true order by v.created_at desc limit 3")
p = "server/services/rights.js"
sub(p, "where requester_id = $1 or owner_id = $1 order by created_at", "where requester_id = $1 or (owner_id = $1 and central is not true) order by created_at")
p = "server/services/crm-whatsapp.js"
sub(p, "where v.owner_id = $1 and v.requester_id = p.user_id", "where v.owner_id = $1 and v.central is not true and v.requester_id = p.user_id")

# 2. Reçu de paiement
p = "server/services/payments.js"
sub(p, "and status in ('PENDING','FAILED','EXPIRED') returning id\", [p.id]);\n        await apply", "and status in ('PENDING','FAILED','EXPIRED') returning id, paid_at\", [p.id]);\n        await apply")
sub(p, "paidPayment: p, completed:", "paidPayment: { ...p, paid_at: moved[0].paid_at }, completed:")
sub(p, "return result.completed ? { ok: true } : result;", "// Non énumérable : la route lit le paiement (reçu), mais il n'est jamais renvoyé au fournisseur.\n      return result.completed ? Object.defineProperty({ ok: true }, \"paidPayment\", { value: result.paidPayment }) : result;")

# 3. Écran « Contacts centralisés »
sh(f"git checkout {C} -- public/js/owner/v-contacts-central.js")
p = "public/js/owner/main.js"
sub(p, 'import { brand, brandUpper }', 'import { contactsCentralView } from "./v-contacts-central.js";\nimport { brand, brandUpper }')
sub(p, '["contacts", "mail", "Contacts & visites"], ', '["contacts", "mail", "Contacts & visites"], ["contacts-centralises", "mail", "Contacts centralisés", { tag: "NOUVEAU" }], ')
sub(p, "const VIEWS = { ", 'const VIEWS = { "contacts-centralises": contactsCentralView, ')
# « Contacts centralisés » : ouvert au personnel, le serveur décide des droits.
sub(p, 'const allowed = (id) => access.all || ', 'const allowed = (id) => id === "contacts-centralises" || access.all || ')
sub("public/js/owner/insight-band.js", '"whatsapp-inbox"]', '"whatsapp-inbox", "contacts-centralises"]')

# 4. Style de la page compte
css = sp.check_output(f"git diff origin/main...{A} -- public/css/profil-onglets.css", shell=True, text=True)
add = "\n".join(l[1:] for l in css.splitlines() if l.startswith("+") and not l.startswith("+++"))
open("public/css/profil-onglets.css", "a", encoding="utf-8").write("\n" + add + "\n")
sh(f"git checkout {A} -- public/js/components/account-access.js")
p = "public/js/components/account-access.js"
sub(p, ' : "Annonceur standard";', ' : null;')
sub(p, 'row(isStaff ? "Équipe" : "Rôle", h("span", { class: `acc-chip${isStaff ? " acc-chip-team" : ""}` }, team)),', 'isStaff ? row("Équipe", h("span", { class: "acc-chip acc-chip-team" }, team)) : null,')
sub(p, 'premiumUntil }) {', 'premiumUntil, plan }) {')
sub(p, '"Premium non actif")', 'plan || "Standard")')
p = "public/js/pages/account.js"
s = open(p, encoding="utf-8").read()
i = s.index('    hasOwnerCenter ? h("a", { class: "btn btn-primary acc-owner-cta"')
j = s.index('    h("div", { class: "grid" },', i)
s = s[:i] + '    accessBar({ items: [hasOwnerCenter ? { label: "Owner Control Center", href: "/owner", badge: m.pendingCount } : null, ...accessLinks] }),\n' + s[j:]
i = s.index('        h("div", { class: "acc-details" },')
j = s.index('        m.statusReason ? h("p"', i)
s = s[:i] + '        statusRows({ accountStatus: m.accountStatus, statusLabel: status, staffRole: m.staffRole, premium: access?.premium, premiumUntil: access?.premiumUntil, plan: m.displayRole }),\n' + s[j:]
s = s.replace('import { linkBar }', 'import { accessBar, statusRows } from "/js/components/account-access.js";\nimport { linkBar }', 1)
open(p, "w", encoding="utf-8").write(s)

# 5. Tests alignés
p = "test/api-links.test.js"
sub(p, "const seg = (p)", '// Contacts centralisés : fichier à part, monté sous /api/contact-central (server/app.js).\nroutes.push(...payoutRoutes(fs.readFileSync(path.join(root, "server/routes/contact-central.js"), "utf8"), "/contact-central"));\nconst seg = (p)')
p = "test/profil-onglets-mobile.test.js"
sub(p, 'length, 2, "deux barres : accès du compte, puis favoris / réclamations / agence / déconnexion")', 'length, 1, "une barre : favoris / réclamations / agence / déconnexion")')
sub(p, '/label: "Accès du compte", items: accessLinks, wrap: true/', '/accessBar\\(\\{ items: \\[.*\\.\\.\\.accessLinks\\] \\}\\)/')
p = "test/contact-central-confidentialite-pg.test.js"
sub(p, "\n    // Le tableau de bord complet", '\n    const visit = `vi-cc-${stamp}`;\n    await db.query("insert into ika_visit_requests (id, listing_id, requester_id, owner_id, proposed_at, note, central) values ($1,$2,$3,$4, now() + interval \'3 days\', $5, true)", [visit, id, visitor, owner, `note-${SECRET}`]);\n    const { createVisitPlanning } = await import("../server/services/visit-planning.js");\n    const visitPlanning = createVisitPlanning({ db, accounts: services.accounts, notify: services.engagement.notify });\n\n    // Le tableau de bord complet')
sub(p, "      await services.engagement.threads(user),\n", "      await services.engagement.threads(user),\n      await services.engagement.visits(user),\n      await visitPlanning.list(user),\n")
sub(p, "    assert.ok(JSON.stringify(await services.rights", '    assert.ok(!ownerView.includes(visit), "visite centralisée visible par le propriétaire");\n    await assert.rejects(() => services.engagement.answerVisit(owner, visit, { accept: true }), (e) => [403, 404].includes(e.status));\n    await assert.rejects(() => visitPlanning.reschedule(owner, visit, { proposedAt: new Date(Date.now() + 5 * 86400000) }), (e) => e.status === 404);\n    assert.ok(JSON.stringify(await services.rights')
p = "test/task-040-account-security.test.js"
s = open(p, encoding="utf-8").read()
i = s.index('  assert.match(account, /class: "btn btn-primary acc-owner-cta"')
j = s.index('\n});', i)
s = s[:i] + """  assert.match(account, /label: "Owner Control Center", href: "\\/owner"/);
  assert.match(account, /statusRows\\(\\{ accountStatus/);
  assert.match(styles, /\\.acc-state-active[^{]*\\{/);
  assert.match(styles, /\\.acc-btn[^{]*\\{/);""" + s[j:]
open(p, "w", encoding="utf-8").write(s)

# 6. Passation
sub("ETAT_REPRISE_AGENT.md", "# État de reprise — référence courante\n", """# État de reprise — référence courante

## Mise à jour — 26/12/2026 — visites centralisées, reçu, écran Contacts centralisés, style du compte
- Branche `fix/visites-recu-contacts-compte-2026-12-26` depuis `main` `ef4a1b63`. Choix du propriétaire du 26/12. Aucune migration. Non fusionnée.
- Fait : propriétaire écarté des visites centralisées (listes, actions, export, compteurs) ; reçu de paiement de nouveau envoyé par le webhook ; écran « Contacts centralisés » (sans bandeau d'analyse, hors écrans délégables) ; style des accès et états du compte.
- Tests locaux PostgreSQL 16 : 1331/1334 ; 3 échecs d'environnement (2 hooks Git, `restore-check`). Recette navigateur et envoi réel du reçu : non faits.
- À supprimer par le propriétaire (pas d'outil côté agent) : `fix/owner-center-responsive-mobile`, `fix/entete-clignotement-2026-12-17`, `docs/task-021-fiches-instruction`.
- Prochaine action : vérifier la CI, recette visuelle, puis décision de fusion.
""")
