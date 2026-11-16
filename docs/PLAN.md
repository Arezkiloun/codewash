# Plan d'équipe CodeWash

Découpage du projet en deux parties autonomes. Chacun avance de son côté, les points de contact sont listés ici (contrats, jalons, règles), et on assemble à la fin pour présenter ensemble.

- Dépôt : `EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29`
- Version reçue : tag `baseline` (premier push, code intact). Toutes les mesures « avant » se font sur ce tag.
- Théo : zone **Cœur du jeu** (logique, état, sauvegardes, mini-jeux).
- Toi : zone **Plateforme** (Electron, performance, sons, styles, bug report, mesures de qualité).

## En bref : qui fait quoi

| Exigence du sujet                                                    | Théo (Cœur)                                                        | Toi (Plateforme)                                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Lancer le projet + le documenter                                     | Fait (README, `docs/LAUNCH.md`, scripts)                           | Build Windows : `docs/BUILD.md`, fix `build-exe.yml`                                            |
| Registre de dette `docs/DEBT.md` (mid-term)                          | Entrées `C-xx` de la zone Cœur                                     | **Propriétaire** : carte, métriques baseline, matrice de risque, plan d'attaque, entrées `P-xx` |
| Filet de sécurité : tests + CI + gates                               | Vitest, CI (`ci.yml`), gates, tests de caractérisation             | Analyse statique dans la CI (`static-analysis.yml`)                                             |
| Jet dirigé : domaine / I/O, horloge, config, globals                 | `App.jsx`, `SkillCard.jsx`, sauvegardes, horloge, aléatoire        | `soundManager.js`, Electron (preload/IPC), styles                                               |
| Points chauds : duplication, couplage, parsers, erreurs silencieuses | Zone Cœur                                                          | Zone Plateforme + logger d'erreurs                                                              |
| Features (4 au total)                                                | **New game** (trivia) + **New game+**                              | **Bug Reporting** + **Improve performance**                                                     |
| Passation                                                            | `ARCHITECTURE.md`, `CHANGELOG.md`, `HOW_TO_ADD_A_GAME.md`, ADR `C` | `RUNBOOK.md`, `PERFORMANCE.md`, `BUG_REPORTING.md`, `BUILD.md`, ADR `P`                         |

## Pourquoi ce découpage

- Presque toute la logique vit dans deux fichiers : `src/App.jsx` (1 492 lignes) et `src/components/skills/SkillCard.jsx` (778 lignes). Celui qui les refactore doit aussi porter les features qui en dépendent : le trivia et New game+ demandent un registre de mini-jeux branché sur ces deux fichiers. Les deux à la fois dans les mêmes fichiers = conflits garantis, donc un seul propriétaire.
- Bug Reporting et Performance vivent autour : `electron/`, `src/main.jsx`, `index.html`, `soundManager.js`, `public/assets/`, `GlobalStyles.jsx`, `BugReportModal.jsx`. Peu de recouvrement avec le Cœur.
- Translation écartée : elle touche toutes les chaînes de tous les composants, en conflit permanent avec le refactor du Cœur. Themes écartée : recouvre les assets des mini-jeux et le registre. On le justifiera en soutenance, et on les note dans le registre comme dette restante.

## Ce qui est déjà fait (J0)

- Premier push = projet intact, tag `baseline`.
- `.gitignore` (le zip et les PDF du sujet ne sont jamais poussés).
- Prettier + passe de formatage unique (bundle produit identique, commit ignoré par `git blame` via `.git-blame-ignore-revs`).
- Vitest + Testing Library + coverage v8, `npm run check` = lint + format + tests avec seuils + build.
- CI `.github/workflows/ci.yml` sur chaque PR : lint, format, tests + rapport de couverture, **diff coverage ≥ 80 %** des lignes modifiées, build.
- README, `docs/LAUNCH.md`, `scripts/setup.sh`, `scripts/setup.ps1`, `.nvmrc`.

Pour démarrer : `git clone`, `./scripts/setup.sh` (ou `.\scripts\setup.ps1`), `npm run check`.

**CI** : les runners hébergés par GitHub (`ubuntu-latest`, `windows-latest`) ne démarrent pas sur l'organisation `EpitechBachelorPromo2028` (« recent account payments have failed or your spending limit needs to be increased »). Les runners auto-hébergés de l'entreprise Epitech, partagés avec les dépôts étudiants, fonctionnent : nos jobs utilisent `runs-on: self-hosted`. Aucun runner Windows n'est disponible, donc `build-exe.yml` n'a pas de cible (zone Plateforme). La protection de `main` reste à demander à l'équipe pédagogique (rôle write seulement).

## Propriété des fichiers

Règle : on ne modifie pas un fichier de l'autre zone sans PR relue par l'autre. Pour un besoin dans la zone de l'autre, on ouvre une issue ou on demande.

| Zone             | Fichiers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cœur (Théo)      | `src/App.jsx`, `src/components/skills/**`, `src/components/profile/**`, `src/components/PhantomEvent.jsx`, `src/components/drawers/MenuDrawer.jsx`, `src/components/drawers/CosmeticsDrawer.jsx`, `src/components/modals/ResetModal.jsx`, `src/components/ui/AchievementToast.jsx`, `src/components/ui/ParentalVerificationModal.jsx`, `src/constants/**` sauf `assets.js`, `src/utils/gameUtils.js`, `src/utils/achievementUtils.js`, `src/utils/mobDisplayUtils.js`, nouveaux `src/domain/**`, `src/games/**`, `src/infra/storage.js`, `src/infra/clock.js`, `src/test/**`, `.github/workflows/ci.yml`, `vite.config.js`, `README.md`, `CONTRIBUTING.md` |
| Plateforme (toi) | `electron/**`, `index.html`, `src/main.jsx`, `src/index.css`, `src/components/ui/**` sauf les deux fichiers ci-dessus, `src/components/drawers/SettingsDrawer.jsx`, `src/components/drawers/MenuDrawer_old.jsx`, `src/components/modals/BugReportModal.jsx`, `src/utils/soundManager.js`, `src/constants/assets.js`, `public/assets/**`, nouveaux `src/features/bug-report/**`, `src/features/loading/**`, `src/infra/logger.js`, `.github/workflows/build-exe.yml`, `.github/workflows/static-analysis.yml`, `scripts/metrics*`, `docs/DEBT.md` (structure), `docs/RUNBOOK.md`, `docs/PERFORMANCE.md`, `docs/BUG_REPORTING.md`, `docs/BUILD.md`           |
| Partagés         | `package.json`, `package-lock.json`, `docs/DEBT.md` (chacun ses entrées), `docs/adr/`, `CHANGELOG.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Contrats entre les deux zones

Ce sont les seuls points où on dépend l'un de l'autre. On les livre tôt, on ne casse pas leur signature sans prévenir.

1. **Logger** (toi, avant le mid-term) : `src/infra/logger.js`
   - `logger.info|warn|error(message, context?)`, `logger.getEntries()` (tampon circulaire, ~500 entrées), `installGlobalHandlers()` (`window.onerror`, `unhandledrejection`).
   - Sert ton bug report (logs d'erreur). Théo l'utilise pour remplacer les `catch { console.warn }` silencieux du Cœur.
2. **Sauvegardes** (Théo, avant le mid-term) : `src/infra/storage.js`
   - `exportSave()` renvoie un objet JSON sérialisable avec toutes les données de jeu. C'est la pièce « game files » de ton bug report.
   - En attendant, lis directement ces clés `localStorage` dans une fonction à toi, tu la remplaceras par `exportSave()` en une ligne : `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1`, `heroSkills_v23` (ancien profil 1), `heroSkills_v23_p{n}`, `borderEffect_p{n}`, `borderColor_p{n}`, `phantomEvent_lastSpawn_v1`.
3. **Sons** (toi) : l'API publique de `soundManager.js` (`playClick`, `playLevelUp`, `playFail`, `playSuccessfulHit`, `playMobHurt(mob)`, `getBGMManager()`, ...) reste stable. Si tu la changes, garde les anciens exports ou préviens. `SkillCard.jsx` crée aujourd'hui des `new Audio(...)` directement : ajoute dans `soundManager` une fonction générique (ex. `playSound(path)`), Théo branchera `SkillCard` dessus.
4. **Horloge et aléatoire** (Théo) : `src/infra/clock.js` (`now()`) et un RNG injectable. Utilise-les si tu as besoin de dates testables.
5. **Chemins d'assets** : si tu convertis ou renommes des fichiers référencés dans `src/constants/gameData.jsx` (fichier Cœur), fais-le en une seule PR annoncée à l'avance, et Théo la relit en priorité.

## Jalons

Dates à caler sur le planning Epitech.

| Jalon | Quand                  | Théo                                                                                                   | Toi                                                                                                                  |
| ----- | ---------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| M0    | Fait                   | Import, outillage, CI, README                                                                          | Clone, `npm run check` passe chez toi                                                                                |
| M1    | Fin semaine 1          | Tests de caractérisation des flux critiques, demande de protection de `main`, `storage.js`, `clock.js` | `npm run metrics`, métriques baseline, carte du code, entrées `P-xx`, analyse statique en CI, `logger.js`            |
| M2    | Mid-term               | Entrées `C-xx` dans `DEBT.md`, premiers refactors du Cœur                                              | `DEBT.md` v1 complet (matrice de risque + plan d'attaque), issues GitHub créées depuis le registre                   |
| M3    | Après mid-term         | `App.jsx` découpé, un composant par mini-jeu, registre de mini-jeux                                    | `soundManager` injectable, preload Electron, `GlobalStyles` sorti en CSS, code mort supprimé, mesures perf « avant » |
| M4    | Avant-dernière semaine | Trivia puis New game+                                                                                  | Bug report puis performance                                                                                          |
| M5    | Dernière semaine       | Gel des features, `ARCHITECTURE.md`, `CHANGELOG.md`, mesures finales                                   | `RUNBOOK.md`, `PERFORMANCE.md` avant/après, statuts finaux du registre                                               |

Avant le mid-term, on fait une répétition ensemble (30 min).

## Ta partie en détail

### 1. Registre de dette `docs/DEBT.md` (obligatoire, mid-term)

Tu es propriétaire du document. Le sujet exige :

- **Carte du code** : modules principaux, qui appelle qui (graphe de dépendances), où vit l'état, où sont les I/O (localStorage, audio, reconnaissance vocale, réseau, Electron). Un graphe de fichiers ne suffit pas : presque tout est dans `App.jsx`. Ajoute une carte interne de `App.jsx` : ses `useState`/`useEffect`/handlers regroupés par responsabilité et ce que chacun lit ou écrit.
- **Une entrée par dette** avec au minimum : ID, emplacement (fichier, fonction), smell, impact, risque, effort, priorité, statut. Format proposé :

  | ID   | Zone       | Emplacement                          | Problème                                                       | Impact | Probabilité | Effort | Priorité | Statut | Issue/PR |
  | ---- | ---------- | ------------------------------------ | -------------------------------------------------------------- | ------ | ----------- | ------ | -------- | ------ | -------- |
  | P-01 | Plateforme | `src/utils/soundManager.js` (module) | État global mutable (`sfxVolume`, singleton BGM), non testable | Moyen  | Haute       | M      | P1       | Ouvert | #12      |

  IDs : `P-xx` pour toi, `C-xx` pour Théo. Statuts : `Ouvert`, `En cours`, `Traité`, `Accepté` (dette gardée volontairement, avec la raison).

- **Métriques baseline**, mesurées sur le tag `baseline` avant tout refactor : couverture (0 % au départ), complexité cyclomatique, duplication, taille des fichiers. Nomme les outils et rends la mesure reproductible avec un script `npm run metrics` qui écrit dans `reports/` (ignoré par git). Outils possibles, à toi de choisir et justifier : `cloc` (taille), règle ESLint `complexity` en sortie JSON ou `typhonjs-escomplex` (complexité), `jscpd` (duplication), `madge` ou `dependency-cruiser` (graphe). Astuce : `git worktree add ../codewash-baseline baseline` pour mesurer la baseline sans quitter ta branche.
- **Matrice de risque** (impact × probabilité) et **plan d'attaque par phases** : dans quel ordre on traite les points chauds et pourquoi.

Ensuite le registre vit : chaque PR de refactor cite son ID, les statuts sont à jour, toute nouvelle dette trouvée est ajoutée, et on remesure après chaque gros refactor (les chiffres avant/après sont notre preuve en soutenance). Crée une issue GitHub par entrée P1/P2 (labels `zone:core`, `zone:platform`, `debt`, `feature`).

Théo t'envoie ses entrées `C-xx` par PR avant M2. Exemples déjà repérés côté Cœur pour éviter les doublons : `App.jsx` monolithique, champs dupliqués par mini-jeu dans l'état des skills, `JSON.parse` des sauvegardes sans validation, `catch` silencieux, `Math.random`/`Date.now` non injectés, `PhantomEvent` qui lit `localStorage` et l'horloge directement.

Pistes côté Plateforme : `MenuDrawer_old.jsx` (231 lignes, importé nulle part), `GlobalStyles.jsx` (1 302 lignes de CSS dans une chaîne JS), `soundManager.js` (état global), `build-exe.yml` (build Windows à chaque push sur `main`, permission `contents: write` inutile), 255 Mo d'assets dont 121 `.wav`, pas de preload Electron, `BugReportModal.jsx` vide.

### 2. Analyse statique dans la CI (obligatoire avant le premier refactor mergé)

- Workflow séparé `.github/workflows/static-analysis.yml` (pas dans `ci.yml`, pour ne pas se marcher dessus). Il tourne sur chaque PR et doit bloquer le merge sur les nouvelles violations.
- Pistes : `eslint-plugin-sonarjs` (CodeQL et SonarCloud gratuit demandent un dépôt public, le nôtre est privé), `jscpd` avec seuil, règles `dependency-cruiser` (pas de cycles, `src/domain` n'importe pas `src/components`), `npm audit --audit-level=high`. Le code legacy aura beaucoup d'alertes : mode rapport sur l'existant, blocage sur le nouveau code, et note le compromis dans `DEBT.md`.
- Corrige `build-exe.yml` : déclenchement sur tag `v*` et `workflow_dispatch` au lieu de chaque push.

### 3. Refactors de ta zone

Chaque refactor référence une entrée `P-xx`, et les tests de caractérisation passent avant de toucher au code.

- `soundManager.js` : sortir l'état global, injecter la fabrique `Audio` pour tester sans son, plus d'erreurs avalées.
- `electron/main.cjs` : preload + `contextBridge` (nécessaire pour les captures d'écran et fichiers du bug report), fenêtre affichée sur `ready-to-show`, CSP.
- `GlobalStyles.jsx` : CSS sorti dans des fichiers `.css`, animations mortes supprimées.
- Code mort : `MenuDrawer_old.jsx`, `src/assets/react.svg`, assets inutilisés.

### 4. Feature Bug Reporting

Le sujet demande : un contact configurable, un rapport complet envoyé depuis le bouton du menu, avec captures d'écran, fichiers de jeu, logs d'erreur. Il pose deux questions auxquelles tu dois répondre : comment on envoie, comment on prouve que c'est reçu.

Le bouton existe déjà et ouvre `BugReportModal` (état `isBugReportOpen` dans `App.jsx`). Tu n'as pas besoin de toucher `App.jsx` : tout se passe dans la modale et dans `src/features/bug-report/`.

Proposition (tu tranches, et tu écris l'ADR) :

- **Formulaire** : description, étapes pour reproduire, contact du joueur (facultatif), cases à cocher pour chaque pièce jointe, aperçu de la capture, bouton Envoyer, état d'envoi et numéro de reçu.
- **Collecte** : capture d'écran (Electron : `webContents.capturePage()` via IPC ; navigateur : `html2canvas` ou ajout manuel), captures supplémentaires ajoutées par le joueur, fichiers de jeu (`exportSave()`), logs (`logger.getEntries()`), environnement (version, OS, versions Electron/Chromium, thème, résolution).
- **Envoi** derrière une interface `transport.send(report) → { id }`, pour pouvoir changer de canal sans toucher l'UI. Exemples : webhook HTTP (un webhook Discord accepte des fichiers, la réception se voit en direct pendant la démo), e-mail via SMTP dans le process Electron (problème des identifiants), repli « enregistrer un .zip + `mailto:` » hors ligne.
- **Contact configurable** : fichier de config + écran de réglages (`SettingsDrawer`), rien en dur, aucun secret commité.
- **Preuve de réception** : tests unitaires avec transport simulé, test d'intégration avec un petit serveur HTTP local lancé dans Vitest qui vérifie le contenu reçu, et un script `scripts/bug-report-receiver` pour la démo qui stocke les rapports reçus et renvoie un ID affiché au joueur.
- **Données personnelles** : jeu pour enfants, pas de données perso envoyées sans accord explicite (RGPD), bon point à défendre.
- Doc : `docs/BUG_REPORTING.md` (configurer le contact, tester la réception).

### 5. Feature Improve performance

Le sujet demande : démarrage instantané, écran de chargement avec le pourcentage du temps restant avant le lancement, jeu plus réactif, animations conservées mais plus fluides, et des mesures qui le prouvent.

1. **Mesurer d'abord** sur `baseline` : temps jusqu'à l'ouverture de la fenêtre Electron, premier rendu, jeu interactif (`performance.mark` dans `main.jsx` et au montage), poids du bundle, nombre et poids des assets chargés au démarrage, FPS des animations du menu (onglet Performance de Chrome), temps de commit React (Profiler), Lighthouse sur la version web.
2. **Corriger** : fenêtre affichée tout de suite avec l'écran de chargement, progression réelle (octets ou assets chargés, estimation du temps restant), sons chargés à la demande au lieu de tous au démarrage, compression (`.wav` → `.ogg`, `.gif` → `.webp`, grosses images), découpage du bundle (`React.lazy` pour les tiroirs et modales), animations sur `transform`/`opacity` uniquement.
3. **Re-rendus de `App.jsx`** : après M3 seulement, quand le fichier est découpé, et en coordination avec Théo.
4. Doc : `docs/PERFORMANCE.md` avec un tableau avant/après et la méthode pour reproduire les mesures.

### 6. Passation (ta part)

- `docs/RUNBOOK.md` : que faire quand ça casse en pleine journée de classe (le jeu ne démarre pas, sauvegarde corrompue, micro qui ne marche pas, réinitialiser un profil, récupérer les logs et envoyer un bug report, revenir à l'exécutable précédent).
- `docs/BUILD.md` : produire et publier l'exécutable Windows.
- ADR de tes choix (`docs/adr/P01-titre.md`, format Contexte / Décision / Conséquences / Statut).
- Statuts finaux des entrées `P-xx` : ce qui reste et pourquoi.

## La partie de Théo (pour info)

- **Filet de sécurité** : tests de caractérisation des flux critiques (calculs dégâts/XP/niveaux, génération des défis, déblocage des succès, sauvegarde et chargement des profils dont la migration `heroSkills_v23`, déroulé d'un combat), seuils de couverture relevés au fur et à mesure.
- **Jet dirigé** : `storage.js` (un seul point d'accès à `localStorage`, schéma versionné, validation au chargement), horloge et RNG injectés, config centralisée, logique sortie d'`App.jsx` vers `src/domain/` et des hooks, `SkillCard` découpé en un composant par mini-jeu.
- **New game** : mini-jeu trivia sur [Open Trivia DB](https://opentdb.com/) (client API avec timeout, repli hors ligne, décodage des entités HTML, tests avec `fetch` simulé), intégré au carrousel sans casser niveaux et succès.
- **New game+** : registre de mini-jeux (`src/games/<id>/`), succès et objets à collectionner pour le trivia, `docs/HOW_TO_ADD_A_GAME.md`.
- **Passation** : `docs/ARCHITECTURE.md` (schéma du système), `CHANGELOG.md` (de `baseline` à la version livrée), ADR `C`, statuts finaux des entrées `C-xx`.

## Règles de travail

- Plus aucun push direct sur `main` à partir de maintenant. On n'a pas les droits admin du dépôt, donc pas de protection de branche technique tant que l'équipe pédagogique ne l'active pas : la règle tient par discipline, et on ne merge jamais une PR rouge. Une branche par sujet : `core/...` ou `platform/...` (ex. `platform/bug-report-transport`).
- Une PR = une intention, petite. Titre : phrase courte en anglais + ID de dette, ex. `Extract the sound state from module globals (P-01)`. Description : entrée traitée, ce qui change, comment c'est testé, chiffres avant/après si refactor.
- CI verte obligatoire. On met la branche à jour avec `main` avant de merger, puis merge commit (pas de squash) pour garder chaque petit commit dans l'historique.
- PR entièrement dans ta zone : tu merges toi-même dès que la CI est verte. PR qui touche un fichier partagé ou de l'autre zone : relecture de l'autre sous 24 h.
- Tests : 100 % du code ajouté, au moins 80 % des lignes modifiées (la CI bloque sous 80 %).
- `package-lock.json` en conflit : ne jamais fusionner à la main. Prendre la version de `main` puis relancer `npm install <tes dépendances>`.
- `DEBT.md` : chacun n'édite que ses entrées. ADR : `docs/adr/C01-...` pour Théo, `docs/adr/P01-...` pour toi, pas de collision de numéros.
- Commits en anglais, phrases courtes, avec ta propre identité git.
- Communication : un message court par jour sur Discord (fait / suivant / bloqué) et un appel à chaque jalon.

## Soutenances

Chacun présente sa zone et ses deux features, mais on doit pouvoir répondre sur tout : on lit les ADR de l'autre avant chaque soutenance.

Le sujet liste les questions auxquelles le dépôt doit répondre. Où on y répond :

| Question du sujet                                      | Document                                                                                       | Qui                 |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------- |
| Installer, lancer, tester sans poser de question       | `README.md`, `scripts/`, `docs/LAUNCH.md`                                                      | Théo                |
| Pourquoi l'architecture est comme ça                   | `docs/ARCHITECTURE.md`, `docs/adr/`                                                            | Les deux            |
| Ce qui a changé depuis la version reçue                | `CHANGELOG.md` + métriques avant/après dans `DEBT.md`                                          | Théo + toi          |
| Que faire quand ça casse pendant une journée de classe | `docs/RUNBOOK.md`                                                                              | Toi                 |
| À quoi ressemble le système, en quelques minutes       | `docs/ARCHITECTURE.md` (schéma)                                                                | Théo                |
| Comment un utilisateur découvre chaque feature         | `docs/BUG_REPORTING.md`, `docs/PERFORMANCE.md`, `docs/HOW_TO_ADD_A_GAME.md`, section du README | Chacun ses features |
| Ce qui n'est pas fait et pourquoi                      | `docs/DEBT.md` (dette restante)                                                                | Les deux            |

## Checklist

Théo

- [x] Premier push intact + tag `baseline`
- [x] Outillage, CI, README, scripts de lancement
- [ ] Tests de caractérisation des flux critiques
- [ ] Protection de `main` (pas admin : à demander à l'équipe pédagogique)
- [ ] `storage.js` + `exportSave()`, `clock.js`, RNG
- [ ] Entrées `C-xx` dans `DEBT.md`
- [ ] Découpage `App.jsx` et `SkillCard.jsx`, registre de mini-jeux
- [ ] Trivia (New game)
- [ ] New game+ (succès, collectionnables, doc d'ajout de jeu)
- [ ] `ARCHITECTURE.md`, `CHANGELOG.md`, ADR `C`

Toi

- [ ] Clone, `npm run check` vert en local
- [ ] `npm run metrics` + métriques baseline
- [ ] `DEBT.md` v1 : carte, entrées `P-xx`, matrice de risque, plan d'attaque
- [ ] Analyse statique dans la CI, `build-exe.yml` corrigé
- [ ] `logger.js`
- [ ] Refactors Plateforme (son, Electron, styles, code mort)
- [ ] Bug Reporting (+ preuve de réception)
- [ ] Performance (+ mesures avant/après)
- [ ] `RUNBOOK.md`, `BUILD.md`, `PERFORMANCE.md`, `BUG_REPORTING.md`, ADR `P`
