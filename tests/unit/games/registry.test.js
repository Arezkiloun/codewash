import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAMES, getGame } from '@/games/registry';
import { getReadingWord } from '@/domain/gameUtils';
import { SKILL_DATA, THEME_CONFIG } from '@/data/gameData';

describe('games registry', () => {
    beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0));
    afterEach(() => vi.restoreAllMocks());

    it('finds every game by challenge type', () => {
        expect(Object.keys(GAMES)).toEqual(['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns', 'trivia']);
        expect(getGame('math')).toBe(GAMES.math);
        expect(getGame('chess')).toBeNull();
    });

    it('gives each game a screen and a challenge', () => {
        Object.values(GAMES).forEach((game) => {
            expect(typeof game.Game).toBe('function');
            expect(game.createChallenge(1)).toEqual(expect.objectContaining({ question: expect.any(String) }));
        });
    });

    it('gives every skill a game and a name in every theme', () => {
        SKILL_DATA.forEach((skill) => {
            expect(getGame(skill.challengeType)).not.toBeNull();
            Object.values(THEME_CONFIG).forEach((theme) => expect(theme.skills[skill.id]?.name).toBeTruthy());
        });
    });

    it('keeps the card options of memory and cleaning', () => {
        expect(GAMES.memory).toMatchObject({ fullCard: true, battleInfo: false });
        expect(GAMES.cleaning).toMatchObject({ battleInfo: false, fixedDifficulty: true });
        expect(GAMES.math.fullCard).toBeUndefined();
    });

    it('asks to read a word of the difficulty', () => {
        const word = getReadingWord(3);
        expect(getGame('reading').createChallenge(3)).toEqual({ type: 'reading', question: word, answer: word });
    });
});
