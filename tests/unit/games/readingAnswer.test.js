import { describe, expect, it } from 'vitest';
import { isReadingAnswer, isReadingMiss } from '@/games/reading/answer';

describe('reading answers', () => {
    it('accepts the word and its homophones', () => {
        expect(isReadingAnswer('TO', 'TO')).toBe(true);
        expect(isReadingAnswer('TWO', 'TO')).toBe(true);
        expect(isReadingAnswer('CAT', 'TO')).toBe(false);
        expect(isReadingAnswer('DOG', 'CAT')).toBe(false);
    });

    it('counts as a miss another word of two letters or more', () => {
        expect(isReadingMiss('DOG', 'CAT')).toBe(true);
        expect(isReadingMiss('A', 'CAT')).toBe(false);
        expect(isReadingMiss('CAT', 'CAT')).toBe(false);
    });
});
