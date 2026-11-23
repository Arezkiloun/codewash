import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendReport } from './sendReport';

describe('sendReport', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('does nothing without an endpoint', async () => {
        expect(await sendReport({}, '')).toEqual({ ok: false, reason: 'not-configured' });
    });

    it('posts the report as JSON and reports success', async () => {
        const fetchMock = vi.fn(() => Promise.resolve({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);
        expect(await sendReport({ description: 'bug' }, 'https://example.test/report')).toEqual({ ok: true });
        expect(fetchMock).toHaveBeenCalledWith('https://example.test/report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ description: 'bug' }),
        });
    });

    it('reports a rejected report with its status', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve({ ok: false, status: 500 })),
        );
        expect(await sendReport({}, 'https://example.test/report')).toEqual({
            ok: false,
            reason: 'rejected',
            status: 500,
        });
    });

    it('reports a network failure', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.reject(new Error('offline'))),
        );
        expect(await sendReport({}, 'https://example.test/report')).toEqual({ ok: false, reason: 'network' });
    });
});
