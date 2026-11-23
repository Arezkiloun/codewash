# Signaler un bug

Depuis le menu principal, le bouton « Bug » envoie un rapport complet à l'adresse configurée.

## Ce que contient le rapport

- La description écrite par le joueur (sans espaces inutiles au début et à la fin).
- Une capture de la fenêtre du jeu (PNG).
- Les logs récents de l'application (500 entrées au maximum, erreurs incluses).
- La sauvegarde du jeu (toutes les données enregistrées, sans rien modifier).
- La version de l'application.

## Configurer l'adresse de réception

L'adresse se règle dans `src/features/bug-report/config.js` :

```js
export const BUG_REPORT_ENDPOINT = 'https://...';
```

Tant que l'adresse est vide, le bouton indique que l'envoi est désactivé.

## Confirmer la réception

Le serveur doit répondre avec un code 2xx. Le jeu affiche alors « Envoyé ». Sinon, il affiche le motif de l'échec (adresse non configurée, réponse refusée ou réseau indisponible).
