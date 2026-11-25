import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureScreenshot } from '@/features/bug-report/captureScreenshot';

describe('captureScreenshot', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('resolves to null outside Electron', async () => {
        vi.stubGlobal('window', {});
        expect(await captureScreenshot()).toBeNull();
    });

    it('asks Electron for the screenshot', async () => {
        vi.stubGlobal('window', { gameApp: { captureScreenshot: vi.fn(() => Promise.resolve('shot')) } });
        expect(await captureScreenshot()).toBe('shot');
    });
});
