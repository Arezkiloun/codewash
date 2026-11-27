import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    MAX_PLAYER_HEALTH,
    healMob,
    loseLevel,
    planHit,
    recordDefeat,
    resolveHit,
    resolveWrongAnswer,
} from '@/domain/combat';
import { createInitialSkill } from '@/domain/profileSave';
import { calculateXPToLevel } from '@/domain/gameUtils';

// XP one point short of the next level
const almostLevelUp = (level, difficulty = 1) => calculateXPToLevel(difficulty, level) - 1;

// A skill at difficulty 1: mob of 60 HP, 12 damage per hit, 5 hits to defeat
const skillAt = (skillId, overrides = {}) => ({ ...createInitialSkill(skillId), ...overrides });

const hit = (skillId, skill, { damage = 12, isInstantDefeat = false } = {}) =>
    resolveHit({
        skill,
        skillId,
        damage,
        actualDamage: isInstantDefeat ? skill.mobHealth : damage,
        isInstantDefeat,
        skillDifficulty: skill.difficulty || 1,
        playerLevel: skill.level,
    });

describe('resolveHit', () => {
    beforeEach(() => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('damages the mob and awards a share of the XP', () => {
        const { skill, events } = hit('math', skillAt('math'));
        expect(skill).toMatchObject({ level: 1, xp: 20, mobHealth: 48, mobMaxHealth: 60 });
        expect(events).toEqual({ defeated: null, levelRestored: false, leveledUp: false, badges: [] });
    });

    it('does not mutate the given skill', () => {
        const before = skillAt('math', { earnedBadges: [] });
        const snapshot = structuredClone(before);
        hit('math', before);
        expect(before).toEqual(snapshot);
    });

    it('fills a missing difficulty and badge list', () => {
        const { skill } = hit('math', skillAt('math', { difficulty: undefined, earnedBadges: undefined }));
        expect(skill.difficulty).toBe(1);
        expect(skill.earnedBadges).toEqual([]);
    });

    it('gives the rest of the XP, a new mob and a level on the last hit', () => {
        const skill = skillAt('math', { xp: 80, mobHealth: 12, currentMob: 'Zombie', currentMobAura: 'frost' });
        const result = hit('math', skill);
        expect(result.skill).toMatchObject({ level: 2, xp: 0, mobHealth: 60, mobMaxHealth: 60 });
        expect(result.skill.currentMob).not.toBe('Zombie');
        expect(result.skill.currentMobAura).not.toBe('frost');
        expect(result.events).toMatchObject({
            defeated: { encounterType: 'hostile', mob: 'Zombie' },
            leveledUp: true,
            badges: [],
        });
    });

    it('defeats an instant-defeat mob in one hit with the full XP', () => {
        const result = hit('cleaning', skillAt('cleaning'), { isInstantDefeat: true });
        expect(result.skill).toMatchObject({ level: 2, xp: 0 });
        expect(result.events.defeated).not.toBeNull();
    });

    it('does not level up when the XP is not enough', () => {
        const skill = skillAt('math', { level: 30, mobHealth: 12, xp: 0 });
        const result = hit('math', skill);
        expect(result.skill.level).toBe(30);
        expect(result.events.leveledUp).toBe(false);
    });

    it('renews the card mob of memory and patterns', () => {
        expect(hit('memory', skillAt('memory', { mobHealth: 12, memoryMob: 'X' })).skill.memoryMob).not.toBe('X');
        const patterns = hit('patterns', skillAt('patterns', { mobHealth: 12, currentMob: 'X', currentMobAura: 'Y' }));
        expect(patterns.skill.currentMob).not.toBe('X');
        expect(patterns.skill.currentMobAura).not.toBe('Y');
    });

    // C-08: the mob recorded as defeated used to differ from the one the card showed
    it('records as defeated the mob shown on the card', () => {
        const skill = skillAt('reading', { mobHealth: 12, currentMob: 'Creeper' });
        expect(hit('reading', skill).events.defeated.mob).toBe('Creeper');
    });

    it('renews the miniboss after a miniboss defeat', () => {
        const skill = skillAt('math', { level: 10, mobHealth: 60, currentMiniboss: 'X', currentMinibossAura: 'Y' });
        const result = hit('math', skill, { isInstantDefeat: true });
        expect(result.events.defeated).toEqual({ encounterType: 'miniboss', mob: 'X' });
        expect(result.skill.currentMiniboss).not.toBe('X');
        expect(result.skill.level).toBe(11);
    });

    it('raises the difficulty, awards a badge and renews the boss after a boss defeat', () => {
        const skill = skillAt('math', {
            level: 20,
            mobHealth: 12,
            xp: almostLevelUp(20),
            currentBoss: 'X',
            currentBossAura: 'Y',
        });
        const result = hit('math', skill);
        expect(result.events.defeated).toEqual({ encounterType: 'boss', mob: 'X' });
        expect(result.events.badges).toEqual([{ level: 20, tier: 1 }]);
        expect(result.skill).toMatchObject({ level: 21, difficulty: 2, earnedBadges: [1], mobMaxHealth: 180 });
        expect(result.skill.currentBoss).not.toBe('X');
    });

    it('gives trivia the same levels, badges and bosses as the other games', () => {
        const skill = skillAt('trivia', { level: 20, mobHealth: 12, xp: almostLevelUp(20), currentBoss: 'X' });
        const result = hit('trivia', skill);
        expect(result.events.defeated).toEqual({ encounterType: 'boss', mob: 'X' });
        expect(result.events.badges).toEqual([{ level: 20, tier: 1 }]);
        expect(result.skill).toMatchObject({ level: 21, difficulty: 2, earnedBadges: [1] });
    });

    it('keeps the mob when the next fight is a boss', () => {
        const skill = skillAt('math', { level: 19, mobHealth: 12, xp: almostLevelUp(19), currentMob: 'Zombie' });
        const result = hit('math', skill);
        expect(result.skill.level).toBe(20);
        expect(result.skill.currentMob).toBe('Zombie');
    });

    it('raises the difficulty without a new badge when the badge is already earned', () => {
        const skill = skillAt('math', { level: 20, mobHealth: 12, xp: almostLevelUp(20), earnedBadges: [1] });
        const result = hit('math', skill);
        expect(result.events.badges).toEqual([]);
        expect(result.skill).toMatchObject({ difficulty: 2, earnedBadges: [1] });
    });

    it('caps the difficulty at 7 and the badges at tier 7', () => {
        const skill = skillAt('math', { level: 160, difficulty: 7, mobHealth: 1, mobMaxHealth: 729 * 60, xp: 0 });
        const result = resolveHit({
            skill,
            skillId: 'math',
            damage: 100000,
            actualDamage: 100000,
            isInstantDefeat: false,
            skillDifficulty: 7,
            playerLevel: 160,
        });
        expect(result.skill.difficulty).toBe(7);
        expect(result.events.badges).toEqual([]);
    });

    it('gives no difficulty or badge to cleaning on a boss level', () => {
        const skill = skillAt('cleaning', { level: 20, mobHealth: 60 });
        const result = hit('cleaning', skill, { isInstantDefeat: true });
        expect(result.skill).toMatchObject({ level: 21, difficulty: 1, earnedBadges: [] });
    });

    it('restores the level lost on death', () => {
        const skill = skillAt('math', { level: 4, lostLevel: true, recoveryDifficulty: 1, mobHealth: 12, xp: 0 });
        const result = hit('math', skill);
        expect(result.events.levelRestored).toBe(true);
        expect(result.skill).toMatchObject({ lostLevel: false, recoveryDifficulty: null });
        expect(result.skill.level).toBeGreaterThanOrEqual(5);
    });
});

describe('recordDefeat', () => {
    it('adds to existing counters', () => {
        const stats = {
            battlesThisSession: 4,
            totalMobsDefeated: 9,
            totalMinibossesDefeated: 1,
            uniqueMinibossesDefeated: ['Witch'],
            uniqueBossesDefeated: ['Wither'],
        };
        expect(recordDefeat(stats, { encounterType: 'hostile', mob: 'Zombie' })).toMatchObject({
            battlesThisSession: 5,
            totalMobsDefeated: 10,
            uniqueMobsDefeated: ['Zombie'],
        });
        expect(recordDefeat(stats, { encounterType: 'miniboss', mob: 'Evoker' })).toMatchObject({
            totalMinibossesDefeated: 2,
            uniqueMinibossesDefeated: ['Witch', 'Evoker'],
        });
        expect(recordDefeat(stats, { encounterType: 'boss', mob: 'Warden' }).uniqueBossesDefeated).toEqual([
            'Wither',
            'Warden',
        ]);
    });

    it('counts a regular mob and remembers it once', () => {
        const stats = recordDefeat({ uniqueMobsDefeated: ['Zombie'] }, { encounterType: 'hostile', mob: 'Zombie' });
        expect(stats).toEqual({ battlesThisSession: 1, totalMobsDefeated: 1, uniqueMobsDefeated: ['Zombie'] });
    });

    it('counts minibosses and bosses separately', () => {
        expect(recordDefeat({}, { encounterType: 'miniboss', mob: 'Witch' })).toEqual({
            battlesThisSession: 1,
            totalMinibossesDefeated: 1,
            uniqueMinibossesDefeated: ['Witch'],
        });
        expect(recordDefeat({ totalBossesDefeated: 2 }, { encounterType: 'boss', mob: 'Wither' })).toEqual({
            battlesThisSession: 1,
            totalBossesDefeated: 3,
            uniqueBossesDefeated: ['Wither'],
        });
    });
});

describe('healMob', () => {
    it('restores the mob to full health', () => {
        expect(healMob({ mobHealth: 12, mobMaxHealth: 60, level: 20 })).toEqual({
            mobHealth: 60,
            mobMaxHealth: 60,
            level: 20,
        });
    });
});

describe('loseLevel', () => {
    it('drops one level and suggests an easier difficulty', () => {
        expect(loseLevel({ level: 5, difficulty: 3 })).toEqual({
            level: 4,
            difficulty: 3,
            lostLevel: true,
            recoveryDifficulty: 2,
        });
    });

    it('never goes below level 1 or difficulty 1', () => {
        expect(loseLevel({ level: 1 })).toEqual({ level: 1, lostLevel: false, recoveryDifficulty: 1 });
    });
});

describe('planHit', () => {
    it('deals the difficulty damage to a common mob', () => {
        expect(planHit(skillAt('math'), 'math')).toEqual({
            damage: 12,
            actualDamage: 12,
            isInstantDefeat: false,
            defeats: false,
        });
    });

    it('defeats the mob when the hit takes its last points', () => {
        expect(planHit(skillAt('math', { mobHealth: 12 }), 'math').defeats).toBe(true);
    });

    it.each(['cleaning', 'memory'])('defeats a %s mob in one hit', (skillId) => {
        expect(planHit(skillAt(skillId), skillId)).toMatchObject({ isInstantDefeat: true, defeats: true });
    });

    it('defeats a miniboss in one hit', () => {
        const plan = planHit(skillAt('math', { level: 10 }), 'math');
        expect(plan).toMatchObject({ isInstantDefeat: true, actualDamage: 60, defeats: true });
    });
});

describe('resolveWrongAnswer', () => {
    it('fully heals a boss and keeps the hearts', () => {
        const boss = skillAt('math', { level: 20, mobHealth: 12 });
        const { skill, playerHealth, events } = resolveWrongAnswer({ skill: boss, playerHealth: 4 });
        expect(skill.mobHealth).toBe(boss.mobMaxHealth);
        expect(playerHealth).toBe(4);
        expect(events).toEqual({ bossHealed: true, died: false });
    });

    it('costs a heart against any other mob', () => {
        const mob = skillAt('math', { level: 5 });
        const result = resolveWrongAnswer({ skill: mob, playerHealth: 4 });
        expect(result).toEqual({ skill: mob, playerHealth: 3, events: { bossHealed: false, died: false } });
    });

    it('costs a level and refills the hearts on the last heart', () => {
        const { skill, playerHealth, events } = resolveWrongAnswer({
            skill: skillAt('math', { level: 5 }),
            playerHealth: 1,
        });
        expect(skill).toMatchObject({ level: 4, lostLevel: true });
        expect(playerHealth).toBe(MAX_PLAYER_HEALTH);
        expect(events).toEqual({ bossHealed: false, died: true });
    });

    it('costs hearts outside a battle without touching any skill', () => {
        expect(resolveWrongAnswer({ skill: null, playerHealth: 1 })).toEqual({
            skill: null,
            playerHealth: MAX_PLAYER_HEALTH,
            events: { bossHealed: false, died: true },
        });
    });
});
