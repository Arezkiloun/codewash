# Build et lancement

## Prérequis

- Node.js 22 (avec nvm : `nvm install 22` puis `nvm use 22`)
- npm
- Sous Windows : WSL2 (Ubuntu) pour le build

## Installer les dépendances

```bash
npm install
```

## Lancer en développement

```bash
npm run dev
```

## Vérifier avant une PR

```bash
npm run check
```

Cette commande enchaîne le lint, la vérification du format, les tests avec couverture (seuils minimum) et le build. Elle doit passer avant chaque PR.

## Construire l'exécutable Windows

```bash
npm run electron:build
```

Le résultat est dans `release/win-unpacked/` : `Level Up RPG.exe` (environ 202 Mo), et le dossier complet (environ 600 Mo). Le format portable échoue sous WSL (wine est requis) : on utilise le dossier non empaqueté.

## Lancer l'exécutable

Ne lance pas l'exe depuis un chemin réseau `\\wsl.localhost\...` : la fenêtre s'ouvre vide, puis se ferme (erreur « GPU process isn't usable »). Copie le dossier sur le disque Windows, puis lance l'exe depuis cette copie :

```bash
cp -r release/win-unpacked /mnt/c/Users/<ton-utilisateur>/Desktop/codewash-test
```

Si la copie échoue avec « Permission denied » ou « Input/output error », le jeu est encore ouvert : ferme-le avec PowerShell (Windows) :

```powershell
Stop-Process -Name "Level Up RPG" -Force
```

## Mesurer le démarrage

Méthode utilisée pour les mesures du registre : chronomètre manuel, trois lancements depuis la copie locale (pas depuis WSL), puis moyenne. Refais la même méthode pour les mesures « après ».

## Mesurer la taille et la qualité

```bash
npm run metrics
```

Chiffres pour `docs/DEBT.md` (taille, complexité, assets). Le script `scripts/metrics.sh` ajoute la duplication (jscpd) et les dépendances (madge).

## Build automatique de l'exécutable

Le build de l'exécutable se déclenche aussi sur un tag `v*`, ou manuellement depuis GitHub Actions.
