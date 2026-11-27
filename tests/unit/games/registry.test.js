import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAMES, getGame } from '@/games/registry';
import { getReadingWord } from '@/domain/gameUtils';

describe('games registry', () => {
    beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0));
    afterEach(() => vi.restoreAllMocks());

    it('finds the games with their own folder by challenge type', () => {
        expect(Object.keys(GAMES)).toEqual(['math', 'reading']);
        expect(getGame('math')).toBe(GAMES.math);
        expect(getGame('writing')).toBeNull();
    });

    it('gives each game a screen and a challenge of its type', () => {
        Object.values(GAMES).forEach((game) => {
            expect(typeof game.Game).toBe('function');
            expect(game.createChallenge(1)).toMatchObject({ type: game.id });
        });
    });

    it('asks to read a word of the difficulty', () => {
        const word = getReadingWord(3);
        expect(getGame('reading').createChallenge(3)).toEqual({ type: 'reading', question: word, answer: word });
    });
});
