import { describe, expect, it } from 'vitest';
import { preloadImages } from '../../../src/infra/preload';

describe('preloadImages', () => {
    it('reports progress up to 100 % when every image loads', async () => {
        const progress = [];
        await preloadImages(
            ['a.png', 'b.png'],
            (value) => progress.push(value),
            () => Promise.resolve(),
        );
        expect(progress).toEqual([50, 100]);
    });

    it('still finishes when an image fails', async () => {
        const progress = [];
        await preloadImages(
            ['a.png', 'b.png'],
            (value) => progress.push(value),
            (url) => (url === 'a.png' ? Promise.reject(new Error('404')) : Promise.resolve()),
        );
        expect(progress.at(-1)).toBe(100);
    });

    it('reports 100 % at once when there is nothing to load', async () => {
        const progress = [];
        await preloadImages([], (value) => progress.push(value));
        expect(progress).toEqual([100]);
    });
});
