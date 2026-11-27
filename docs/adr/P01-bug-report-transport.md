# P01 — Transport du rapport de bug

## Statut

Accepté.

## Contexte

Le jeu envoie les rapports de bug vers un webhook Discord. L'URL est fournie au build par `VITE_BUG_REPORT_URL`, alimentée par le secret GitHub `BUG_REPORT_URL`.

## Décision

Le jeu envoie le rapport directement au webhook, en multipart. Si l'envoi échoue, le rapport est téléchargé pour être transmis à la main.

## Risque accepté

L'URL du webhook est copiée dans le JavaScript de l'exécutable. Quiconque possède l'exécutable peut la lire, poster sur le canal ou le supprimer. Risque accepté pour ce projet scolaire.

Parade : si l'URL est exposée, régénérer le webhook dans Discord, puis mettre à jour le secret `BUG_REPORT_URL`.
