import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    getDefaultStats,
    isAchievementUnlocked,
    getCurrentTier,
    getNextTier,
    getTierProgress,
    getNewlyUnlockedAchievements,
    getNewTierAchievements,
    addUniqueToArray,
    recordLoginDate,
    getAchievementDisplayName,
} from '@/domain/achievementUtils.js';

describe('achievementUtils', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    describe('getDefaultStats', () => {
        it('returns default initial player statistics', () => {
            const stats = getDefaultStats();
            expect(stats).toEqual({
                phantomsCaught: 0,
                totalMobsDefeated: 0,
                totalBossesDefeated: 0,
                totalMinibossesDefeated: 0,
                totalDeaths: 0,
                uniqueMobsDefeated: [],
                uniqueBossesDefeated: [],
                uniqueMinibossesDefeated: [],
                themeChanges: 0,
                borderChanges: 0,
                battlesThisSession: 0,
                loginDates: [],
                perfectMemoryGames: 0,
                achievementsUnlocked: [],
            });
        });

        it('returns a new object instance on each call', () => {
            const stats1 = getDefaultStats();
            const stats2 = getDefaultStats();
            expect(stats1).not.toBe(stats2);
            expect(stats1.uniqueMobsDefeated).not.toBe(stats2.uniqueMobsDefeated);
        });
    });

    describe('isAchievementUnlocked', () => {
        it('returns false for unknown achievement id', () => {
            expect(isAchievementUnlocked('non_existent_id', {}, {})).toBe(false);
        });

        it('checks unlock condition for tiered achievement', () => {
            // phantom_hunter tier 0 requires 5 phantoms
            expect(isAchievementUnlocked('phantom_hunter', { phantomsCaught: 0 }, {})).toBe(false);
            expect(isAchievementUnlocked('phantom_hunter', { phantomsCaught: 4 }, {})).toBe(false);
            expect(isAchievementUnlocked('phantom_hunter', { phantomsCaught: 5 }, {})).toBe(true);
            expect(isAchievementUnlocked('phantom_hunter', { phantomsCaught: 20 }, {})).toBe(true);
        });

        it('checks tiered achievement based on skill levels', () => {
            // combined_levels tier 0 requires 100 combined skill levels
            const lowSkills = { reading: { level: 40 }, math: { level: 50 } };
            const highSkills = { reading: { level: 50 }, math: { level: 50 } };
            expect(isAchievementUnlocked('combined_levels', {}, lowSkills)).toBe(false);
            expect(isAchievementUnlocked('combined_levels', {}, highSkills)).toBe(true);
        });

        it('checks one-time achievement with stats', () => {
            expect(isAchievementUnlocked('first_steps', { totalMobsDefeated: 0 }, {})).toBe(false);
            expect(isAchievementUnlocked('first_steps', { totalMobsDefeated: 1 }, {})).toBe(true);
        });

        it('checks one-time achievement with skills', () => {
            expect(isAchievementUnlocked('level_up', {}, { reading: { level: 1 } })).toBe(false);
            expect(isAchievementUnlocked('level_up', {}, { reading: { level: 2 } })).toBe(true);
        });

        it('checks completionist achievements with array requirements', () => {
            const allMinibosses = ['Creaking', 'Elder Guardian', 'Ravager', 'Wither Skeleton'];
            expect(isAchievementUnlocked('mini_master', { uniqueMinibossesDefeated: [] }, {})).toBe(false);
            expect(isAchievementUnlocked('mini_master', { uniqueMinibossesDefeated: ['Creaking'] }, {})).toBe(false);
            expect(isAchievementUnlocked('mini_master', { uniqueMinibossesDefeated: allMinibosses }, {})).toBe(true);
        });
    });

    describe('getCurrentTier', () => {
        it('returns -1 for unknown achievement id', () => {
            expect(getCurrentTier('unknown_id', {}, {})).toBe(-1);
        });

        it('returns -1 for non-tiered achievement', () => {
            expect(getCurrentTier('first_steps', { totalMobsDefeated: 10 }, {})).toBe(-1);
        });

        it('returns -1 when progress has not reached tier 0', () => {
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 0 }, {})).toBe(-1);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 4 }, {})).toBe(-1);
        });

        it('returns 0 when tier 0 is reached', () => {
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 5 }, {})).toBe(0);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 9 }, {})).toBe(0);
        });

        it('returns correct tier index as progress increases', () => {
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 10 }, {})).toBe(1);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 15 }, {})).toBe(2);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 20 }, {})).toBe(3);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 25 }, {})).toBe(4);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 50 }, {})).toBe(5);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 75 }, {})).toBe(6);
        });

        it('returns highest tier index at or above max level', () => {
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 100 }, {})).toBe(7);
            expect(getCurrentTier('phantom_hunter', { phantomsCaught: 500 }, {})).toBe(7);
        });
    });

    describe('getNextTier', () => {
        it('returns null for unknown achievement id', () => {
            expect(getNextTier('unknown_id', {}, {})).toBeNull();
        });

        it('returns null for non-tiered achievement', () => {
            expect(getNextTier('first_steps', { totalMobsDefeated: 5 }, {})).toBeNull();
        });

        it('returns tier 0 when no tier has been reached yet', () => {
            const next = getNextTier('phantom_hunter', { phantomsCaught: 0 }, {});
            expect(next).toEqual({ level: 5, tierName: 'Bronze Ghost Buster' });
        });

        it('returns tier 1 when tier 0 has been reached', () => {
            const next = getNextTier('phantom_hunter', { phantomsCaught: 5 }, {});
            expect(next).toEqual({ level: 10, tierName: 'Silver Ghost Buster' });
        });

        it('returns null when player is at max tier', () => {
            const next = getNextTier('phantom_hunter', { phantomsCaught: 100 }, {});
            expect(next).toBeNull();
        });
    });

    describe('getTierProgress', () => {
        it('returns 0 for unknown achievement id', () => {
            expect(getTierProgress('unknown_id', {}, {})).toBe(0);
        });

        it('returns 0 for non-tiered achievement', () => {
            expect(getTierProgress('first_steps', { totalMobsDefeated: 5 }, {})).toBe(0);
        });

        it('returns 100 at or above max tier', () => {
            expect(getTierProgress('phantom_hunter', { phantomsCaught: 100 }, {})).toBe(100);
            expect(getTierProgress('phantom_hunter', { phantomsCaught: 200 }, {})).toBe(100);
        });

        it('calculates progress percentage towards tier 0 from zero', () => {
            // Level 0 -> Next tier is 5 -> progress = 2 -> 2/5 = 40%
            expect(getTierProgress('phantom_hunter', { phantomsCaught: 0 }, {})).toBe(0);
            expect(getTierProgress('phantom_hunter', { phantomsCaught: 2 }, {})).toBe(40);
        });

        it('calculates progress percentage between tiers', () => {
            // Tier 0 is level 5, Tier 1 is level 10 -> range = 5
            // At 5: (5 - 5) / 5 = 0%
            expect(getTierProgress('phantom_hunter', { phantomsCaught: 5 }, {})).toBe(0);
            // At 8: (8 - 5) / 5 = 60%
            expect(getTierProgress('phantom_hunter', { phantomsCaught: 8 }, {})).toBe(60);
        });
    });

    describe('getNewlyUnlockedAchievements', () => {
        it('returns empty array when no stats have changed', () => {
            const stats = getDefaultStats();
            expect(getNewlyUnlockedAchievements(stats, stats, {}, {})).toEqual([]);
        });

        it('detects a newly unlocked one-time achievement', () => {
            const oldStats = { totalMobsDefeated: 0 };
            const newStats = { totalMobsDefeated: 1 };
            const result = getNewlyUnlockedAchievements(oldStats, newStats, {}, {});
            expect(result).toContain('first_steps');
        });

        it('detects multiple newly unlocked achievements simultaneously', () => {
            const oldStats = { totalMobsDefeated: 0, totalDeaths: 0 };
            const newStats = { totalMobsDefeated: 1, totalDeaths: 1 };
            const result = getNewlyUnlockedAchievements(oldStats, newStats, {}, {});
            expect(result).toContain('first_steps');
            expect(result).toContain('ouch');
        });

        it('does not re-report already unlocked achievements', () => {
            const oldStats = { totalMobsDefeated: 1 };
            const newStats = { totalMobsDefeated: 5 };
            const result = getNewlyUnlockedAchievements(oldStats, newStats, {}, {});
            expect(result).not.toContain('first_steps');
        });

        it('detects when a tiered achievement reaches tier 0 for the first time', () => {
            const oldStats = { phantomsCaught: 4 };
            const newStats = { phantomsCaught: 5 };
            const result = getNewlyUnlockedAchievements(oldStats, newStats, {}, {});
            expect(result).toContain('phantom_hunter');
        });
    });

    describe('getNewTierAchievements', () => {
        it('returns empty array when no tier advances', () => {
            const oldStats = { phantomsCaught: 2 };
            const newStats = { phantomsCaught: 3 };
            expect(getNewTierAchievements(oldStats, newStats, {}, {})).toEqual([]);
        });

        it('detects when an achievement advances to tier 0', () => {
            const oldStats = { phantomsCaught: 0 };
            const newStats = { phantomsCaught: 5 };
            const result = getNewTierAchievements(oldStats, newStats, {}, {});
            expect(result).toEqual([{ achievementId: 'phantom_hunter', tierIndex: 0 }]);
        });

        it('detects when an achievement advances from tier 0 to tier 1', () => {
            const oldStats = { phantomsCaught: 5 };
            const newStats = { phantomsCaught: 10 };
            const result = getNewTierAchievements(oldStats, newStats, {}, {});
            expect(result).toEqual([{ achievementId: 'phantom_hunter', tierIndex: 1 }]);
        });

        it('detects when multiple tiers are jumped at once', () => {
            const oldStats = { phantomsCaught: 0 };
            const newStats = { phantomsCaught: 15 };
            const result = getNewTierAchievements(oldStats, newStats, {}, {});
            expect(result).toEqual([{ achievementId: 'phantom_hunter', tierIndex: 2 }]);
        });

        it('does not report when progress decreases', () => {
            const oldStats = { phantomsCaught: 15 };
            const newStats = { phantomsCaught: 5 };
            expect(getNewTierAchievements(oldStats, newStats, {}, {})).toEqual([]);
        });
    });

    describe('addUniqueToArray', () => {
        it('adds a new item to an empty array', () => {
            expect(addUniqueToArray([], 'Zombie')).toEqual(['Zombie']);
        });

        it('adds a new item to an array that does not contain it', () => {
            expect(addUniqueToArray(['Zombie'], 'Skeleton')).toEqual(['Zombie', 'Skeleton']);
        });

        it('returns the exact same array reference if item is already present', () => {
            const original = ['Zombie', 'Skeleton'];
            const result = addUniqueToArray(original, 'Zombie');
            expect(result).toBe(original);
            expect(result).toEqual(['Zombie', 'Skeleton']);
        });

        it('handles array with duplicate items without mutating', () => {
            const original = ['Zombie', 'Zombie'];
            const result = addUniqueToArray(original, 'Zombie');
            expect(result).toBe(original);
        });
    });

    describe('recordLoginDate', () => {
        it('adds today date when array is empty', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));

            const result = recordLoginDate([]);
            expect(result).toEqual(['2026-01-15']);
        });

        it('returns the same array reference if today is already recorded', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));

            const dates = ['2026-01-15'];
            const result = recordLoginDate(dates);
            expect(result).toBe(dates);
        });

        it('appends today date when other dates are already present', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));

            const result = recordLoginDate(['2026-01-13', '2026-01-14']);
            expect(result).toEqual(['2026-01-13', '2026-01-14', '2026-01-15']);
        });

        it('records UTC date instead of local timezone date', () => {
            // Current behavior, suspected bug: recordLoginDate uses toISOString() which produces UTC calendar date rather than local calendar date
            vi.useFakeTimers();
            // 2026-01-15 23:30 in UTC-5 is 2026-01-16 04:30 in UTC
            vi.setSystemTime(new Date('2026-01-15T23:30:00-05:00'));

            const result = recordLoginDate([]);
            expect(result).toEqual(['2026-01-16']);
        });
    });

    describe('getAchievementDisplayName', () => {
        it('returns empty string for unknown achievement id', () => {
            expect(getAchievementDisplayName('unknown_id', {}, {})).toBe('');
        });

        it('returns achievement name for non-tiered achievement', () => {
            expect(getAchievementDisplayName('first_steps', {}, {})).toBe('First Steps');
        });

        it('returns base achievement name when tiered achievement has not reached tier 0', () => {
            expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 0 }, {})).toBe('Ghost Buster');
            expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 4 }, {})).toBe('Ghost Buster');
        });

        it('returns tier name when tiered achievement reaches tier 0', () => {
            expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 5 }, {})).toBe('Bronze Ghost Buster');
        });

        it('returns higher tier name as progress advances', () => {
            expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 10 }, {})).toBe('Silver Ghost Buster');
            expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 100 }, {})).toBe(
                'Mythic Ghost Buster',
            );
        });
    });
});
