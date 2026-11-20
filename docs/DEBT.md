# Registre de dette — zone Plateforme

## Mesures de départ (tag `baseline`)

| Mesure | Valeur | Outil / commande |
|---|---|---|
| Taille | 23 fichiers, 5 686 lignes | `scripts/metrics.sh ../codewash-baseline/src baseline` |
| Duplication | 6 clones, 144 lignes (2,53 %) | jscpd 5.4.3 |
| Complexité | 14 fonctions au-dessus de 10, pire cas : 107 (`SkillCard.jsx`) | ESLint `complexity`, seuil 10 |
| Couverture | 0 % au départ | — |
| Dépendances | 35 vulnérabilités (26 high, 1 critical) | `npm audit` après `npm ci` |

Mesures actuelles (branche `main`) : duplication 1,24 % (86 lignes, hors tests), complexité inchangée (14 fonctions). Les refactors de Théo ne sont pas encore fusionnés.

## Carte du code

- `electron/main.cjs` : fenêtre Electron, sans preload ni `contextBridge`.
- `src/main.jsx` → `src/App.jsx` (1 492 lignes) : état et logique du jeu, relié aux composants.
- E/S : `localStorage` (App, PhantomEvent), audio (`soundManager.js`, `new Audio` dans `SkillCard`), reconnaissance vocale (jeu de lecture), réseau (aucun pour l'instant).

## Entrées

| ID | Zone | Emplacement | Problème | Impact | Probabilité | Effort | Priorité | Statut |
|---|---|---|---|---|---|---|---|---|
| P-01 | Plateforme | `src/components/drawers/MenuDrawer_old.jsx` | Fichier mort, importé nulle part, duplique `MenuDrawer` (3 clones) | Faible | Haute | S | P1 | Ouvert |
| P-02 | Plateforme | `src/utils/soundManager.js` | État global mutable (volume, singleton BGM), non testable | Moyen | Haute | M | P1 | Ouvert |
| P-03 | Plateforme | `electron/main.cjs` | Pas de preload ni `contextBridge`, pas de CSP | Élevé | Moyenne | M | P1 | Ouvert |
| P-04 | Plateforme | `public/assets/` | 255 Mo d'assets non compressés (121 `.wav`), servis tels quels | Élevé | Haute | M | P1 | Ouvert |
| P-05 | Plateforme | `src/components/ui/GlobalStyles.jsx` | 1 302 lignes de CSS dans une chaîne JS | Moyen | Moyenne | M | P2 | Ouvert |
| P-06 | Plateforme | `.github/workflows/build-exe.yml` | Build à chaque push sur `main`, `contents: write` inutile | Faible | Haute | S | P2 | Ouvert |
| P-07 | Plateforme | dépendances (`package.json`) | 35 vulnérabilités signalées par npm | Moyen | Moyenne | S | P2 | Ouvert |
| P-08 | Plateforme | `src/components/ui/MobWithAura.jsx` | Complexité 11 (seuil 10) | Faible | Faible | S | P3 | Ouvert |

Dette signalée à Théo (zone Cœur, non traitée ici) : `App.jsx`, `SkillCard.jsx`, `CosmeticsDrawer.jsx`, `MenuDrawer.jsx`, `ProfileCard.jsx`, `gameUtils.js`.

## Matrice de risque

- **Traiter en premier** (impact élevé, probabilité haute) : P-02, P-04.
- **Quick win** (faible effort, gain mesurable) : P-01, P-06.
- **Ensuite** : P-03 (nécessaire pour le bug report), P-05, P-07.
- **Garder** : P-08 (faible impact, à traiter si le temps le permet).

## Plan d'attaque

1. P-01 : supprimer le fichier mort, remesurer la duplication.
2. P-06 : corriger le déclencheur du build Windows.
3. P-02 : sortir l'état global de `soundManager`, avec tests.
4. P-03 : preload Electron, pour le bug report.
5. P-04 : compresser les assets, chargement à la demande.
6. P-05 et P-07 : après les précédents.

Chaque PR cite son ID et remesure les métriques concernées.

## Justification de l'ordre

On commence par les quick wins (P-01, P-06) pour valider la méthode sur des changements petits et mesurables : mesurer, changer, remesurer. Ensuite on traite les risques élevés (P-02, P-04), qui demandent plus de tests. P-03 passe avant le bug report, car il en est un prérequis.

## Carte interne de App.jsx

**État** (regroupé par responsabilité) :
- Profil : `currentProfile`, `profileNames`, `parentStatus`, `playerHealth`
- Progression : `skills`, `activeTheme`, `stats`, `achievementToast`
- Combat : `battlingSkillId`, `battleDifficulty`, `challengeData`, `damageNumbers`, `bossHealing`, `showDeathOverlay`, `showLevelRestored`, `lootBox`
- Menus et modales : `isMenuOpen`, `isSettingsOpen`, `isCosmeticsOpen`, `isResetOpen`, `isBugReportOpen`, `isFullscreen`
- Interaction : `isListening`, `spokenText`, `selectedIndex`, `isDragging`, `dragStartX`
- Audio : `bgmVol`, `sfxVol`
- Cosmétiques : `selectedBorder`, `borderColor`

**Effets** : 9 `useEffect` (lignes 319 à 1174). À détailler dans la suite de M2 : lesquels écrivent dans le stockage et lesquels gèrent le son.
