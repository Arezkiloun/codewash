// Envoie le rapport en JSON. Une réponse 2xx veut dire que le rapport est reçu.
export const sendReport = async (report, endpoint) => {
    if (!endpoint) return { ok: false, reason: 'not-configured' };
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(report),
        });
        if (!response.ok) return { ok: false, reason: 'rejected', status: response.status };
        return { ok: true };
    } catch {
        return { ok: false, reason: 'network' };
    }
};
