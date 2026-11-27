import { afterEach, describe, expect, it, vi } from 'vitest';
import { preloadImages } from '../../../src/infra/preload';

class FakeImage {
    set src(url) {
        setTimeout(() => (url.includes('broken') ? this.onerror() : this.onload()), 0);
    }
}

describe('preloadImages with the default image loader', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reports 100 % once every image has loaded or failed', async () => {
        vi.stubGlobal('Image', FakeImage);
        const onProgress = vi.fn();

        await preloadImages(['ok.png', 'broken.png'], onProgress);

        expect(onProgress).toHaveBeenCalledTimes(2);
        expect(onProgress).toHaveBeenLastCalledWith(100);
    });
});
