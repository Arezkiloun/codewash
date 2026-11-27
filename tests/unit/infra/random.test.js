import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRandom, random } from '@/infra/random';

// Returns the given values in turn
const sequence = (...values) => {
    let i = 0;
    return () => values[i++ % values.length];
};

describe('random', () => {
    afterEach(() => {
        random.use();
        vi.restoreAllMocks();
    });

    it('reads Math.random by default, at each call', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.25);
        expect(createRandom().float()).toBe(0.25);
    });

    it('draws integers with both bounds included', () => {
        const rng = createRandom(sequence(0, 0.999));
        expect(rng.int(1, 9)).toBe(1);
        expect(rng.int(1, 9)).toBe(9);
    });

    it('picks an item of an array', () => {
        const rng = createRandom(sequence(0, 0.5, 0.999));
        expect([rng.pick(['a', 'b', 'c']), rng.pick(['a', 'b', 'c']), rng.pick(['a', 'b', 'c'])]).toEqual([
            'a',
            'b',
            'c',
        ]);
    });

    it('lets tests replace the source, then restore it', () => {
        const spy = vi.spyOn(Math, 'random').mockReturnValue(0.75);
        random.use(() => 0.1);
        expect(random.float()).toBe(0.1);
        random.use();
        expect(random.float()).toBe(0.75);
        expect(spy).toHaveBeenCalledTimes(1);
    });
});
