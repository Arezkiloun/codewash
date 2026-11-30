import { logger } from '../../infra/logger';
import { storage } from '../../infra/storage';

// Assemble le rapport envoyé au contact : description, logs et sauvegarde du jeu.
// Les captures d'écran sont ajoutées par Electron (preload), pas ici.
export const collectReport = ({ description, appVersion }) => ({
    description: description.trim(),
    appVersion,
    logs: logger.getEntries(),
    save: storage.exportSave(),
});
