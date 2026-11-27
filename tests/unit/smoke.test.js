import { describe, expect, it } from 'vitest';
import { SKILL_DATA } from '@/data/gameData';

describe('test harness', () => {
    it('loads the game data module', () => {
        expect(SKILL_DATA.map((s) => s.id)).toEqual([
            'reading',
            'math',
            'writing',
            'cleaning',
            'memory',
            'patterns',
            'trivia',
        ]);
    });
});
