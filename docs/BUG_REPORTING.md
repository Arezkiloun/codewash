# Signaler un bug

Depuis l'écran de jeu, le bouton « Bug » (en bas à droite) envoie un rapport complet à l'adresse configurée.

## Ce que contient le rapport

- La description écrite par le joueur (sans espaces inutiles au début et à la fin).
- Les logs récents de l'application (500 entrées au maximum, erreurs incluses).
- La sauvegarde du jeu (toutes les données enregistrées, sans rien modifier).
- La version de l'application.

## Configurer l'adresse de réception

L'adresse est lue au moment du build, dans la variable `VITE_BUG_REPORT_URL` :

- en local, dans `.env.local` (fichier jamais commité), pour l'exe construit sur ton PC ;
- dans le secret GitHub `BUG_REPORT_URL`, pour le workflow de build.

Si la variable est absente, le rapport est téléchargé à la place de l'envoi.

## Confirmer la réception

Le serveur doit répondre avec un code 2xx. Le jeu affiche alors « Merci, le rapport est bien reçu ». Sinon, il affiche « Envoi impossible : le rapport a été téléchargé », et le fichier est enregistré pour être transmis à la main.
