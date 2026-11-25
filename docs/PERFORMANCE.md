# Performance

## Avant (23/11/2026, main 9b7263f)

- Dossier `dist/` : 243 Mo
- Dossier `public/assets/` : 242 Mo
- JS : 364,86 ko (103,62 ko gzippé)
- CSS : 61,80 ko (11,08 ko gzippé)
- Taille de l'exécutable : à mesurer (sur Windows, `npm run electron:build`)
- Temps de démarrage : à mesurer
- Temps par image pendant une bataille : à mesurer

## Après (écran de chargement, #43, branche perf/P-43-loading)

- JS : 366,26 ko (104,05 ko gzippé)
- CSS : 61,96 ko (11,12 ko gzippé)
- Temps de démarrage (Finish médian, Chrome, cache désactivé) : 669 ms avant, 512 ms après (6 et 10 mesures, forte variance)
- Requêtes au démarrage : 24 avant, 25 après
- Taille de l'exécutable : à mesurer
- Temps par image pendant une bataille : à mesurer
- Remarque : l'écran de chargement n'accélère pas forcément le téléchargement total. Son effet principal est de montrer la progression pendant l'attente.

## Taille de l'exécutable Windows (main 44064e8)

- Dossier `release/win-unpacked` : 600 Mo (non compressé, borne haute)
- `resources/app.asar` : 274 Mo (code et assets, dont environ 200 Mo de WAV)
- Mesure sans les mp3 non suivis. Le build portable échoue sous WSL (wine requis) : le dossier est produit quand même, mais l'exe n'a pas le patch d'icône ni d'intégrité.

## Temps par image pendant une bataille

- Bataille de maths, `npm run preview`, branche `fix/sound-paths`, 600 images par essai, pendant le jeu :
  - essai 1 : intervalle moyen 16,6 ms, pire 17,2 ms
  - essai 2 : intervalle moyen 16,7 ms, pire 33,4 ms
- Retenu : 16,7 ms en moyenne, soit 60 images par seconde.
- Deux essais hors jeu (sans bataille) ont donné 48,5 ms et 28,0 ms : exclus de la mesure, cause non identifiée.
