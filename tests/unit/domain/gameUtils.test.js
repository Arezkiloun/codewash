import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    getRandomMob,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomBoss,
    getEncounterType,
    getMobForSkill,
    getDifficultyMultiplier,
    calculateDamage,
    calculateMobHealth,
    getExpectedDifficulty,
    calculateXPReward,
    calculateXPToLevel,
    getReadingWord,
    generateMathProblem,
    getWordForDifficulty,
    getItemsForLength,
} from '@/domain/gameUtils.js';

describe('gameUtils', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('getRandomMob', () => {
        it('returns a mob from hostile pool using Math.random', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getRandomMob()).toBe('Blaze');
        });

        it('returns the last mob when Math.random is near 1', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0.999);
            expect(getRandomMob()).toBe('Zombie');
        });

        it('excludes the specified mob from the pool', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getRandomMob('Blaze')).toBe('Bogged');
        });
    });

    describe('getRandomFriendlyMob', () => {
        it('returns a friendly mob using Math.random', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getRandomFriendlyMob()).toBe('Allay');
        });

        it('returns a friendly mob when Math.random selects another index', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0.5);
            expect(typeof getRandomFriendlyMob()).toBe('string');
        });
    });

    describe('getRandomMiniboss', () => {
        it('returns the first miniboss when Math.random is 0', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getRandomMiniboss()).toBe('Creaking');
        });

        it('returns the last miniboss when Math.random is near 1', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0.999);
            expect(getRandomMiniboss()).toBe('Wither Skeleton');
        });
    });

    describe('getRandomBoss', () => {
        it('returns the first boss when Math.random is 0', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getRandomBoss()).toBe('Ender Dragon');
        });

        it('returns the last boss when Math.random is near 1', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0.999);
            expect(getRandomBoss()).toBe('Wither');
        });
    });

    describe('getEncounterType', () => {
        it('returns hostile for level 0', () => {
            // Current behavior, suspected bug: level 0 yields levelInCycle = 0, returning hostile instead of handling non-positive levels
            expect(getEncounterType(0)).toBe('hostile');
        });

        it('returns hostile for level 1', () => {
            expect(getEncounterType(1)).toBe('hostile');
        });

        it('returns hostile for level 9', () => {
            expect(getEncounterType(9)).toBe('hostile');
        });

        it('returns miniboss for level 10', () => {
            expect(getEncounterType(10)).toBe('miniboss');
        });

        it('returns hostile for level 11 and 19', () => {
            expect(getEncounterType(11)).toBe('hostile');
            expect(getEncounterType(19)).toBe('hostile');
        });

        it('returns boss for level 20', () => {
            expect(getEncounterType(20)).toBe('boss');
        });

        it('repeats the cycle correctly for level 30 and 40', () => {
            expect(getEncounterType(30)).toBe('miniboss');
            expect(getEncounterType(40)).toBe('boss');
        });
    });

    describe('getMobForSkill', () => {
        describe('cleaning skill', () => {
            it('returns Ender Chest for level 0', () => {
                // Current behavior, suspected bug: level 0 evaluates to Ender Chest because 0 % 20 === 0
                expect(getMobForSkill({ id: 'cleaning' }, { level: 0 })).toBe('Ender Chest');
            });

            it('returns Ender Chest for multiples of 20', () => {
                expect(getMobForSkill({ id: 'cleaning' }, { level: 20 })).toBe('Ender Chest');
                expect(getMobForSkill({ id: 'cleaning' }, { level: 40 })).toBe('Ender Chest');
            });

            it('returns Shulker Box for multiples of 5 not divisible by 20', () => {
                expect(getMobForSkill({ id: 'cleaning' }, { level: 5 })).toBe('Shulker Box');
                expect(getMobForSkill({ id: 'cleaning' }, { level: 10 })).toBe('Shulker Box');
                expect(getMobForSkill({ id: 'cleaning' }, { level: 15 })).toBe('Shulker Box');
            });

            it('cycles through standard chests for other levels', () => {
                expect(getMobForSkill({ id: 'cleaning' }, { level: 1 })).toBe('Chest');
                expect(getMobForSkill({ id: 'cleaning' }, { level: 2 })).toBe('Trapped Chest');
                expect(getMobForSkill({ id: 'cleaning' }, { level: 3 })).toBe('Barrel');
                expect(getMobForSkill({ id: 'cleaning' }, { level: 4 })).toBe('Bundle');
                // Level 6 skips Chest because (6 - 1) % 4 === 1
                expect(getMobForSkill({ id: 'cleaning' }, { level: 6 })).toBe('Trapped Chest');
            });
        });

        describe('memory skill', () => {
            it('returns stored memoryMob when present', () => {
                expect(getMobForSkill({ id: 'memory' }, { level: 1, memoryMob: 'Axolotl' })).toBe('Axolotl');
            });

            it('generates random friendly mob when memoryMob is missing', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'memory' }, { level: 1 })).toBe('Allay');
            });
        });

        describe('boss encounters', () => {
            it('returns stored currentBoss at level 20', () => {
                expect(getMobForSkill({ id: 'reading' }, { level: 20, currentBoss: 'Warden' })).toBe('Warden');
            });

            it('generates random boss if currentBoss is missing at level 20', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'reading' }, { level: 20 })).toBe('Ender Dragon');
            });
        });

        describe('miniboss encounters', () => {
            it('returns stored currentMiniboss at level 10', () => {
                expect(getMobForSkill({ id: 'reading' }, { level: 10, currentMiniboss: 'Ravager' })).toBe('Ravager');
            });

            it('generates random miniboss if currentMiniboss is missing at level 10', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'reading' }, { level: 10 })).toBe('Creaking');
            });
        });

        describe('combat skills on hostile levels', () => {
            it('returns stored mob for reading skill', () => {
                expect(getMobForSkill({ id: 'reading' }, { level: 1, readingMob: 'Creeper' })).toBe('Creeper');
            });

            it('falls back to getRandomMob(null) for reading skill if readingMob is missing', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'reading' }, { level: 1 })).toBe('Blaze');
            });

            it('returns stored mob for math skill', () => {
                expect(getMobForSkill({ id: 'math' }, { level: 1, mathMob: 'Skeleton' })).toBe('Skeleton');
            });

            it('falls back to getRandomMob(null) for math skill if mathMob is missing', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'math' }, { level: 1 })).toBe('Blaze');
            });

            it('returns stored mob for writing skill', () => {
                expect(getMobForSkill({ id: 'writing' }, { level: 1, writingMob: 'Spider' })).toBe('Spider');
            });

            it('falls back to getRandomMob(null) for writing skill if writingMob is missing', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'writing' }, { level: 1 })).toBe('Blaze');
            });

            it('returns stored mob for patterns skill', () => {
                expect(getMobForSkill({ id: 'patterns' }, { level: 1, patternMob: 'Zombie' })).toBe('Zombie');
            });

            it('falls back to getRandomMob(null) for patterns skill if patternMob is missing', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'patterns' }, { level: 1 })).toBe('Blaze');
            });
        });

        describe('fallback for unknown skill id', () => {
            it('returns currentMob if it is a valid hostile mob', () => {
                expect(getMobForSkill({ id: 'unknown_skill' }, { level: 1, currentMob: 'Creeper' })).toBe('Creeper');
            });

            it('generates random hostile mob if currentMob is invalid', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'unknown_skill' }, { level: 1, currentMob: 'InvalidMob' })).toBe('Blaze');
            });

            it('generates random hostile mob if currentMob is missing', () => {
                vi.spyOn(Math, 'random').mockReturnValue(0);
                expect(getMobForSkill({ id: 'unknown_skill' }, { level: 1 })).toBe('Blaze');
            });
        });
    });

    describe('getDifficultyMultiplier', () => {
        it('calculates 3^(difficulty-1)', () => {
            expect(getDifficultyMultiplier(1)).toBe(1);
            expect(getDifficultyMultiplier(2)).toBe(3);
            expect(getDifficultyMultiplier(3)).toBe(9);
            expect(getDifficultyMultiplier(4)).toBe(27);
            expect(getDifficultyMultiplier(5)).toBe(81);
            expect(getDifficultyMultiplier(6)).toBe(243);
            expect(getDifficultyMultiplier(7)).toBe(729);
        });

        it('returns fractional power for difficulty 0', () => {
            expect(getDifficultyMultiplier(0)).toBeCloseTo(1 / 3);
        });
    });

    describe('calculateDamage', () => {
        it('calculates damage scaled by difficulty regardless of player level', () => {
            expect(calculateDamage(1, 1)).toBe(12);
            expect(calculateDamage(100, 1)).toBe(12);
            expect(calculateDamage(1, 2)).toBe(36);
            expect(calculateDamage(5, 3)).toBe(108);
        });
    });

    describe('calculateMobHealth', () => {
        it('calculates mob health as 5x base damage scaled by difficulty', () => {
            expect(calculateMobHealth(1)).toBe(60);
            expect(calculateMobHealth(2)).toBe(180);
            expect(calculateMobHealth(3)).toBe(540);
        });
    });

    describe('getExpectedDifficulty', () => {
        it('returns 0 for level 0', () => {
            // Current behavior, suspected bug: level 0 returns expected difficulty 0, which is below the valid difficulty range of 1-7
            expect(getExpectedDifficulty(0)).toBe(0);
        });

        it('returns 1 for levels 1 to 20', () => {
            expect(getExpectedDifficulty(1)).toBe(1);
            expect(getExpectedDifficulty(10)).toBe(1);
            expect(getExpectedDifficulty(20)).toBe(1);
        });

        it('returns 2 for levels 21 to 40', () => {
            expect(getExpectedDifficulty(21)).toBe(2);
            expect(getExpectedDifficulty(40)).toBe(2);
        });

        it('returns 3 for level 41', () => {
            expect(getExpectedDifficulty(41)).toBe(3);
        });

        it('caps at difficulty 7 for high levels', () => {
            expect(getExpectedDifficulty(121)).toBe(7);
            expect(getExpectedDifficulty(140)).toBe(7);
            expect(getExpectedDifficulty(200)).toBe(7);
        });
    });

    describe('calculateXPReward', () => {
        it('returns base reward when playerLevel is undefined', () => {
            expect(calculateXPReward(1)).toBe(100);
            expect(calculateXPReward(2)).toBe(300);
            expect(calculateXPReward(3, undefined)).toBe(900);
        });

        it('returns full reward when difficulty >= expectedDifficulty', () => {
            expect(calculateXPReward(1, 1)).toBe(100);
            expect(calculateXPReward(2, 1)).toBe(300);
            expect(calculateXPReward(2, 21)).toBe(Math.floor(100 * Math.pow(1.035, 20) * 3));
        });

        it('applies penalty factor when difficulty < expectedDifficulty', () => {
            // Level 25 -> expectedDifficulty = 2; playing at diff 1 -> gap = 1, penalty = 0.3
            const fullReward = Math.floor(100 * Math.pow(1.035, 24) * 1);
            const expectedReward = Math.floor(fullReward * 0.3);
            expect(calculateXPReward(1, 25)).toBe(expectedReward);
        });

        it('handles level 0 edge case', () => {
            // playerLevel = 0 -> expectedDifficulty = 0 -> diff (1) >= expected (0) -> fullReward
            const fullReward = Math.floor(100 * Math.pow(1.035, -1) * 1);
            expect(calculateXPReward(1, 0)).toBe(fullReward);
        });
    });

    describe('calculateXPToLevel', () => {
        it('returns base XP scaled by difficulty when playerLevel is undefined', () => {
            expect(calculateXPToLevel(1)).toBe(100);
            expect(calculateXPToLevel(2)).toBe(300);
            expect(calculateXPToLevel(3, undefined)).toBe(900);
        });

        it('calculates XP based on expected difficulty when playerLevel is defined', () => {
            expect(calculateXPToLevel(1, 1)).toBe(100);
        });

        it('ignores difficulty parameter when playerLevel is provided', () => {
            // Current behavior, suspected bug: calculateXPToLevel ignores the difficulty parameter when playerLevel is provided
            const withDiff1 = calculateXPToLevel(1, 1);
            const withDiff5 = calculateXPToLevel(5, 1);
            expect(withDiff1).toBe(withDiff5);
            expect(withDiff5).toBe(100);
        });

        it('scales exponentially with player level', () => {
            // Level 21 -> expectedDifficulty = 2 -> multiplier = 3
            const expectedXP = Math.floor(100 * Math.pow(1.035, 20) * 3);
            expect(calculateXPToLevel(1, 21)).toBe(expectedXP);
        });
    });

    describe('getReadingWord', () => {
        it('returns funny long word for difficulty 7', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getReadingWord(7)).toBe('ANTIDISESTABLISHMENTARIANISM');
        });

        it('returns 3-character word for difficulty 1', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getReadingWord(1)).toBe('CAT');
        });

        it('returns words for difficulties 2 through 6', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getReadingWord(2)).toBe('BOOK');
            expect(getReadingWord(3)).toBe('APPLE');
            expect(getReadingWord(4)).toBe('BANANA');
            expect(getReadingWord(5)).toBe('DIAMOND');
            expect(getReadingWord(6)).toBe('SKELETON');
        });

        it('falls back to difficulty 1 for unknown difficulty', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getReadingWord(99)).toBe('CAT');
        });
    });

    describe('generateMathProblem', () => {
        it('generates nightmare problem for difficulty 7', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const problem = generateMathProblem(7);
            expect(problem.type).toBe('math');
            expect(problem.isNightmare).toBe(true);
            expect(problem.question).toBe('((25 - 10) × 4 + 18) ÷ 2 - 7 = ?');
            expect(problem.answer).toBe('32');
        });

        it('generates pemdas problem for difficulty 6', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const problem = generateMathProblem(6);
            expect(problem.type).toBe('math');
            expect(problem.isPemdas).toBe(true);
            expect(problem.question).toBe('3 + 4 × 2 = ?');
            expect(problem.answer).toBe('11');
        });

        it('generates addition problem for difficulty 1', () => {
            vi.spyOn(Math, 'random')
                .mockReturnValueOnce(0) // op: '+'
                .mockReturnValueOnce(0.2) // a: floor(0.2 * 10) + 0 = 2
                .mockReturnValueOnce(0.5); // b: floor(0.5 * 10) + 0 = 5
            const problem = generateMathProblem(1);
            expect(problem.type).toBe('math');
            expect(problem.question).toBe('2 + 5 = ?');
            expect(problem.answer).toBe('7');
        });

        it('generates subtraction problem for difficulty 3', () => {
            vi.spyOn(Math, 'random')
                .mockReturnValueOnce(0.9) // op: '-'
                .mockReturnValueOnce(0.5) // a: floor(0.5 * 21) + 0 = 10
                .mockReturnValueOnce(0.3); // b: floor(0.3 * 10) + 1 = 4
            const problem = generateMathProblem(3);
            expect(problem.question).toBe('10 - 4 = ?');
            expect(problem.answer).toBe('6');
        });

        it('produces negative result when a is 0 in subtraction', () => {
            // Current behavior, suspected bug: when a = 0, b = floor(random * 0) + 1 = 1, resulting in 0 - 1 = -1 despite "// Ensure positive result"
            vi.spyOn(Math, 'random')
                .mockReturnValueOnce(0.9) // op: '-'
                .mockReturnValueOnce(0) // a: 0
                .mockReturnValueOnce(0); // b: floor(0 * 0) + 1 = 1
            const problem = generateMathProblem(3);
            expect(problem.question).toBe('0 - 1 = ?');
            expect(problem.answer).toBe('-1');
        });

        it('generates multiplication problem for difficulty 4', () => {
            vi.spyOn(Math, 'random')
                .mockReturnValueOnce(0.9) // op: '*'
                .mockReturnValueOnce(0.2) // a
                .mockReturnValueOnce(0.4); // b
            const problem = generateMathProblem(4);
            expect(problem.question).toContain('×');
            expect(problem.type).toBe('math');
        });

        it('generates division problem for difficulty 5', () => {
            vi.spyOn(Math, 'random')
                .mockReturnValueOnce(0.99) // op: '/'
                .mockReturnValueOnce(0.2) // b
                .mockReturnValueOnce(0.3); // quotient
            const problem = generateMathProblem(5);
            expect(problem.question).toContain('÷');
            expect(problem.type).toBe('math');
        });

        it('falls back to default addition for unknown difficulty', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const problem = generateMathProblem(99);
            expect(problem.question).toBe('0 + 0 = ?');
            expect(problem.answer).toBe('0');
        });
    });

    describe('getWordForDifficulty', () => {
        it('returns word from pool 1 for difficulty 1', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const result = getWordForDifficulty(1);
            expect(result.word).toBe('ALLAY');
            expect(result.displayName).toBe('Allay');
            expect(result.image).toBe('assets/mobs/friendly/allay.gif');
        });

        it('returns words for difficulties 2 through 5', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getWordForDifficulty(2).word).toBe('ALLAY');
            expect(getWordForDifficulty(3).word).toBe('CHICKEN');
            expect(getWordForDifficulty(4).word).toBe('ARMADILLO');
            expect(getWordForDifficulty(5).word).toBe('ARMADILLO');
        });

        it('caps pool at 5 for difficulties 6 and 7', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            expect(getWordForDifficulty(6).word).toBe('ARMADILLO');
            expect(getWordForDifficulty(7).word).toBe('ARMADILLO');
        });

        it('falls back to difficulty 1 pool when difficulty is 0 or pool is empty', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const result = getWordForDifficulty(0);
            expect(result.word).toBe('ALLAY');
        });
    });

    describe('getItemsForLength', () => {
        it('returns a single item matching the target length', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const result = getItemsForLength(3);
            expect(result.items).toEqual([{ word: 'CAT', length: 3 }]);
            expect(result.combinedAnswer).toBe('CAT');
            expect(result.images).toEqual(['assets/mobs/friendly/cat.png']);
        });

        it('returns combined items when no single item matches length', () => {
            // Target length 17: no single word has length 17, combines REDSTONE (8) + NETHERITE (9)
            const result = getItemsForLength(17);
            expect(result.items).toHaveLength(2);
            expect(result.combinedAnswer).toBe('REDSTONENETHERITE');
            expect(result.images).toEqual(['assets/items/tnt.png', 'assets/items/tnt.png']);
        });

        it('falls back to the closest single item when no combination matches', () => {
            // Target length 99: fallback to closest item in WRITING_WORD_INDEX (length 15)
            const result = getItemsForLength(99);
            expect(result.items).toEqual([{ word: 'WITHERSKELETON', length: 15 }]);
            expect(result.combinedAnswer).toBe('WITHERSKELETON');
            expect(result.images).toEqual(['assets/mobs/miniboss/witherskeleton.png']);
        });
    });
});
