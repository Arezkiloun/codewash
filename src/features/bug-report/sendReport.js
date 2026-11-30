// Envoie le rapport au webhook Discord en multipart : un résumé dans `content`, les fichiers en pièces jointes.
// Une réponse 2xx veut dire que le rapport est reçu.
const summarize = ({ description, appVersion }) => {
    const text = (description || '').trim().slice(0, 200) || '(sans description)';
    return `Bug : ${text} (version ${appVersion || 'inconnue'})`;
};

const jsonFile = (data) => new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });

// Fichiers joints, dans l'ordre : files[0] le rapport, puis la capture et la sauvegarde si elles existent
const attachmentsOf = ({ capture, save, ...details }) =>
    [
        [jsonFile(details), 'report.json'],
        capture && [capture, 'capture.png'],
        save && [jsonFile(save), 'save.json'],
    ].filter(Boolean);

export const buildReportForm = (report) => {
    const form = new FormData();
    form.append('payload_json', JSON.stringify({ content: summarize(report) }));
    attachmentsOf(report).forEach(([file, name], index) => form.append(`files[${index}]`, file, name));
    return form;
};

export const sendReport = async (report, endpoint) => {
    if (!endpoint) return { ok: false, reason: 'not-configured' };
    try {
        const response = await fetch(endpoint, { method: 'POST', body: buildReportForm(report) });
        if (!response.ok) return { ok: false, reason: 'rejected', status: response.status };
        return { ok: true };
    } catch {
        return { ok: false, reason: 'network' };
    }
};
