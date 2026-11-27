import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendReport } from '../../../src/features/bug-report/sendReport';

describe('sendReport', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('does nothing without an endpoint', async () => {
        expect(await sendReport({}, '')).toEqual({ ok: false, reason: 'not-configured' });
    });

    it('posts the report as a multipart message with a summary and the report file', async () => {
        const fetchMock = vi.fn(() => Promise.resolve({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);
        expect(await sendReport({ description: 'bug', appVersion: '1.0' }, 'https://example.test/report')).toEqual({
            ok: true,
        });
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe('https://example.test/report');
        expect(options.method).toBe('POST');
        expect(options.body).toBeInstanceOf(FormData);
        expect(JSON.parse(options.body.get('payload_json')).content).toContain('bug');
        expect(options.body.get('files[0]').name).toBe('report.json');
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
