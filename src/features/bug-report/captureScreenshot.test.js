import { afterEach, describe, expect, it } from 'vitest';
import { captureScreenshot } from './captureScreenshot';

describe('captureScreenshot', () => {
    afterEach(() => {
        delete window.gameApp;
    });

    it('returns null outside Electron', async () => {
        expect(await captureScreenshot()).toBeNull();
    });

    it('returns the image given by Electron', async () => {
        window.gameApp = { captureScreenshot: () => Promise.resolve('abc') };
        expect(await captureScreenshot()).toBe('abc');
    });
});
