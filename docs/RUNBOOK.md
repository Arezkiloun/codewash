# Lancer le jeu

Ce guide explique comment lancer Level Up RPG, pas à pas, sans connaître le code.

## Ce qu'il faut installer une seule fois

1. **Node.js 22** (version indiquée dans le fichier `.nvmrc`).
2. Dans le dossier du projet, installer les dépendances :

   ```bash
   npm ci
   ```

## Lancer le jeu en développement

```bash
npm run electron:dev
```

La fenêtre du jeu s'ouvre. Pour arrêter, ferme la fenêtre ou fais `Ctrl+C` dans le terminal.

## Vérifier que tout va bien

```bash
npm run check
```

Cette commande vérifie le style du code, lance les tests et construit le jeu. Si elle affiche « ✓ » à la fin, le projet est sain.

## Construire l'exécutable Windows

```bash
npm run electron:build
```

Le fichier `LevelUpRPG-Portable.exe` est créé dans le dossier `release/`. Il se lance sans installation.

## En cas de problème

- **Une commande n'est pas trouvée** : vérifie que tu utilises Node 22 (`nvm use 22`).
- **Le jeu ne s'ouvre pas** : relance `npm ci`, puis `npm run electron:dev`.
- **Un test échoue** : copie le message d'erreur et envoie-le à l'équipe.
