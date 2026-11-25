import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    DEFAULT_THEME,
    createInitialSkill,
    createInitialSkills,
    readProfileSummary,
    readSkills,
    readStats,
    readTheme,
    summarizeLevels,
    upgradeSkill,
} from '@/domain/profileSave';
import { getDefaultStats } from '@/domain/achievementUtils';

describe('profileSave', () => {
    beforeEach(() => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createInitialSkill', () => {
        it('starts at level 1, difficulty 1 with a full health mob', () => {
            expect(createInitialSkill('math')).toMatchObject({
                level: 1,
                xp: 0,
                difficulty: 1,
                earnedBadges: [],
                mobHealth: 60,
                mobMaxHealth: 60,
                lostLevel: false,
                recoveryDifficulty: null,
            });
        });

        it('picks one card mob and aura, and a friendly mob for memory only', () => {
            const math = createInitialSkill('math');
            expect(math.currentMob).toEqual(expect.any(String));
            expect(math.currentMobAura).toEqual(expect.any(String));
            expect(math.memoryMob).toBeNull();
            expect(math).not.toHaveProperty('mathMob');
            expect(createInitialSkill('memory').memoryMob).toEqual(expect.any(String));
        });

        it('creates one skill per game', () => {
            expect(Object.keys(createInitialSkills())).toEqual([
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

    describe('upgradeSkill', () => {
        it('fills every field missing from an old save', () => {
            const skill = upgradeSkill('reading', { level: 4 });
            expect(skill).toMatchObject({
                level: 4,
                difficulty: 1,
                earnedBadges: [],
                mobHealth: 60,
                mobMaxHealth: 60,
                lostLevel: false,
                recoveryDifficulty: null,
            });
            expect(skill.currentMob).toEqual(expect.any(String));
            expect(skill.currentMobAura).toEqual(expect.any(String));
            expect(skill.currentMiniboss).toEqual(expect.any(String));
            expect(skill.currentBoss).toEqual(expect.any(String));
        });

        it('sizes the mob health on the saved difficulty', () => {
            expect(upgradeSkill('math', { difficulty: 2 }).mobMaxHealth).toBe(180);
            expect(upgradeSkill('math', { difficulty: 0 }).mobMaxHealth).toBe(60);
        });

        it('keeps the values already saved', () => {
            const saved = {
                difficulty: 3,
                earnedBadges: [1],
                mobHealth: 10,
                mobMaxHealth: 540,
                lostLevel: true,
                recoveryDifficulty: 2,
                memoryMob: 'Allay',
                currentMob: 'Zombie',
                currentMobAura: 'frost',
                currentMiniboss: 'A',
                currentBoss: 'B',
                currentMinibossAura: 'C',
                currentBossAura: 'D',
            };
            expect(upgradeSkill('memory', { ...saved })).toEqual(saved);
        });

        // C-08: the card shows the same mob after the update
        it('moves the card mob of an old save to the one field per card', () => {
            const skill = upgradeSkill('reading', {
                currentMob: 'Zombie',
                readingMob: 'Creeper',
                readingMobAura: 'lava',
                mathMob: null,
                mathMobAura: null,
                patternMob: null,
            });
            expect(skill).toMatchObject({ currentMob: 'Creeper', currentMobAura: 'lava' });
            ['readingMob', 'readingMobAura', 'mathMob', 'mathMobAura', 'patternMob'].forEach((field) =>
                expect(skill).not.toHaveProperty(field),
            );
        });

        it('adds no encounter mobs to cleaning and memory', () => {
            expect(upgradeSkill('cleaning', {}).currentBoss).toBeUndefined();
            expect(upgradeSkill('memory', {}).memoryMob).toEqual(expect.any(String));
        });
    });

    describe('readSkills', () => {
        it('returns fresh skills when there is no save', () => {
            expect(readSkills(null).math).toMatchObject({ level: 1, xp: 0 });
        });

        it('reads the skills stored under the skills key', () => {
            const skills = readSkills(JSON.stringify({ skills: { math: { level: 8, xp: 12 } } }));
            expect(skills.math).toMatchObject({ level: 8, xp: 12, difficulty: 1 });
            expect(skills.reading.level).toBe(1);
        });

        it('reads the legacy format with skills at the root', () => {
            expect(readSkills(JSON.stringify({ writing: { level: 6 } })).writing.level).toBe(6);
        });

        it('keeps unknown skills from the save', () => {
            expect(readSkills(JSON.stringify({ skills: { chess: { level: 2 } } })).chess).toMatchObject({
                level: 2,
                difficulty: 1,
            });
        });

        it('ignores a save that is not an object', () => {
            expect(readSkills('null').math.level).toBe(1);
            expect(readSkills('[1,2]').math.level).toBe(1);
            expect(console.warn).toHaveBeenCalledWith('Ignored a saved profile that is not an object:', null);
        });

        it('ignores entries that are not objects', () => {
            const skills = readSkills(JSON.stringify({ skills: { math: 'oops', reading: { level: 3 } } }));
            expect(skills.math.level).toBe(1);
            expect(skills.reading.level).toBe(3);
            expect(readSkills(JSON.stringify({ skills: 'oops', math: { level: 4 } })).math.level).toBe(4);
        });

        it('resets invalid levels, XP and difficulties', () => {
            const skills = readSkills(
                JSON.stringify({
                    skills: {
                        math: { level: '5', xp: -3, difficulty: 9 },
                        reading: { level: 0, xp: 'a', difficulty: 2.5 },
                        writing: { level: 12, xp: 40, difficulty: 7 },
                    },
                }),
            );
            expect(skills.math).toMatchObject({ level: 1, xp: 0, difficulty: 1 });
            expect(skills.reading).toMatchObject({ level: 1, xp: 0, difficulty: 1 });
            expect(skills.writing).toMatchObject({ level: 12, xp: 40, difficulty: 7 });
        });

        it('falls back to fresh skills and warns on a corrupted save', () => {
            expect(readSkills('{oops').math.level).toBe(1);
            expect(console.warn).toHaveBeenCalledWith('Failed to parse saved skills:', expect.any(SyntaxError));
        });
    });

    describe('readTheme', () => {
        it('returns the saved theme or the default one', () => {
            expect(readTheme(JSON.stringify({ theme: 'kpop' }))).toBe('kpop');
            expect(readTheme(JSON.stringify({}))).toBe(DEFAULT_THEME);
            expect(readTheme(null)).toBe(DEFAULT_THEME);
        });

        it('warns on a corrupted save', () => {
            expect(readTheme('{oops')).toBe(DEFAULT_THEME);
            expect(console.warn).toHaveBeenCalledWith('Failed to parse theme:', expect.any(SyntaxError));
        });
    });

    describe('readStats', () => {
        it('merges the saved stats with the defaults', () => {
            expect(readStats(JSON.stringify({ stats: { totalDeaths: 2 } }))).toEqual({
                ...getDefaultStats(),
                totalDeaths: 2,
            });
        });

        it('returns the defaults without saved stats', () => {
            expect(readStats(null)).toEqual(getDefaultStats());
            expect(readStats(JSON.stringify({ skills: {} }))).toEqual(getDefaultStats());
        });

        it('warns on a corrupted save', () => {
            expect(readStats('{oops')).toEqual(getDefaultStats());
            expect(console.warn).toHaveBeenCalledWith('Failed to parse stats:', expect.any(SyntaxError));
        });
    });

    describe('summarizeLevels', () => {
        it('adds the levels and finds the highest, ignoring invalid entries', () => {
            expect(summarizeLevels({ a: { level: 3 }, b: { level: 7 }, c: null, d: { level: '9' } })).toEqual({
                totalLevel: 10,
                highestLevel: 7,
            });
        });
    });

    describe('readProfileSummary', () => {
        it('returns null when the profile has no save', () => {
            expect(readProfileSummary(null)).toBeNull();
        });

        it('summarizes both save formats', () => {
            const skills = { math: { level: 4 }, reading: { level: 2 } };
            expect(readProfileSummary(JSON.stringify({ skills, theme: 'spy' }))).toEqual({
                totalLevel: 6,
                highestLevel: 4,
                skills,
                theme: 'spy',
            });
            expect(readProfileSummary(JSON.stringify(skills)).theme).toBe(DEFAULT_THEME);
        });

        it('returns null and warns on a corrupted save', () => {
            expect(readProfileSummary('{oops')).toBeNull();
            expect(console.warn).toHaveBeenCalledWith('Failed to parse profile stats:', expect.any(SyntaxError));
        });
    });
});
