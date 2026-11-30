import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendReport } from '../../../src/features/bug-report/sendReport';

// Faux serveur : enregistre chaque requête et répond 2xx, comme un vrai endpoint.
const fakeEndpoint = () => {
    const received = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url, options) => {
            received.push({ url, form: options.body });
            return { ok: true, status: 200 };
        }),
    );
    return received;
};

describe('bug report reception', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('delivers the description to the endpoint and reports success', async () => {
        const received = fakeEndpoint();
        const report = { description: 'Le son ne marche pas', appVersion: 'test', logs: [], save: null };

        const result = await sendReport(report, 'https://reports.test/submit');

        expect(result).toEqual({ ok: true });
        expect(received).toHaveLength(1);
        expect(received[0].url).toBe('https://reports.test/submit');
        expect(JSON.parse(received[0].form.get('payload_json')).content).toContain('Le son ne marche pas');
    });
});
