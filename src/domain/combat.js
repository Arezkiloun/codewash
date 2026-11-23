// Combat rules: what a right answer does to a skill (damage, XP, defeat, level ups, badges, new mobs)
// and what a wrong one costs (boss healing, hearts, death). Pure apart from the random mobs and auras
// picked for the next encounter. Side effects (sounds, toasts, loot box) are described in the returned
// events and performed by the caller.

import {
    calculateDamage,
    calculateMobHealth,
    calculateXPReward,
    calculateXPToLevel,
    getEncounterType,
    getRandomBoss,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomMob,
} from './gameUtils';
import { getRandomAura } from './mobDisplayUtils';
import { addUniqueToArray } from './achievementUtils';

export const MAX_PLAYER_HEALTH = 10;

const BOSS_LEVEL_INTERVAL = 20;
const MAX_DIFFICULTY = 7;
const MAX_BADGE_TIER = 7;

// Mob and aura shown on the card of the combat games, renewed after each defeat
const CARD_MOB_FIELDS = {
    reading: { mob: 'readingMob', aura: 'readingMobAura' },
    math: { mob: 'mathMob', aura: 'mathMobAura' },
    writing: { mob: 'writingMob', aura: 'writingMobAura' },
};

const isBossLevel = (level) => level % BOSS_LEVEL_INTERVAL === 0;

// Total XP of a mob is split evenly between the hits needed to defeat it, the last hit gets the rounding rest
const xpForHit = ({ skill, damage, isInstantDefeat, skillDifficulty, playerLevel, defeated }) => {
    const totalXPReward = calculateXPReward(skillDifficulty, playerLevel);
    const effectiveDamage = isInstantDefeat ? skill.mobMaxHealth : damage;
    const hitsToKill = Math.ceil(skill.mobMaxHealth / effectiveDamage);
    const xpPerHit = Math.floor(totalXPReward / hitsToKill);
    if (!defeated) return xpPerHit;
    const hitsDealt = Math.ceil((skill.mobMaxHealth - skill.mobHealth) / effectiveDamage);
    return totalXPReward - hitsDealt * xpPerHit;
};

const defeatedMob = (skill, encounterType) => {
    if (encounterType === 'boss') return skill.currentBoss;
    if (encounterType === 'miniboss') return skill.currentMiniboss;
    return skill.currentMob;
};

// New mobs and auras after a defeat
const renewMobs = (next, skill, skillId, encounterType) => {
    if (skillId === 'memory') next.memoryMob = getRandomFriendlyMob();
    if (skillId === 'patterns') {
        next.patternMob = getRandomMob(skill.currentMob);
        next.patternMobAura = getRandomAura();
    }
    const card = CARD_MOB_FIELDS[skillId];
    if (card) {
        next[card.mob] = getRandomMob(skill[card.mob]);
        next[card.aura] = getRandomAura();
    }
    if (encounterType === 'miniboss') {
        next.currentMiniboss = getRandomMiniboss();
        next.currentMinibossAura = getRandomAura();
    }
    if (encounterType === 'boss') {
        next.currentBoss = getRandomBoss();
        next.currentBossAura = getRandomAura();
    }
};

// Level ups from the XP pool. Crossing a boss level (20, 40...) raises the difficulty and awards a badge,
// except for cleaning. Returns the badges awarded.
const levelUp = (next, skill, skillId) => {
    const badges = [];
    const xpToLevel = calculateXPToLevel(next.difficulty, next.level);
    if (next.xp < xpToLevel) return badges;

    const oldLevel = next.level;
    next.level += Math.floor(next.xp / xpToLevel);
    next.xp = next.xp % xpToLevel;

    if (skillId !== 'cleaning') {
        for (let lvl = oldLevel; lvl < next.level; lvl++) {
            if (isBossLevel(lvl) && lvl > 0) {
                const tier = Math.floor(lvl / BOSS_LEVEL_INTERVAL);
                if (next.difficulty < MAX_DIFFICULTY) next.difficulty++;
                if (!next.earnedBadges.includes(tier) && tier <= MAX_BADGE_TIER) {
                    next.earnedBadges.push(tier);
                    badges.push({ level: lvl, tier });
                }
            }
        }
    }

    // New mob unless the next fight is a boss or the level right after one
    if (!isBossLevel(next.level) && !isBossLevel(next.level - 1)) next.currentMob = getRandomMob(skill.currentMob);
    return badges;
};

/**
 * Damage of a right answer. Cleaning, memory and minibosses fall in one hit.
 * @returns {{ damage: number, actualDamage: number, isInstantDefeat: boolean, defeats: boolean }}
 */
export const planHit = (skill, skillId) => {
    const damage = calculateDamage(skill.level, skill.difficulty || 1);
    const isInstantDefeat =
        skillId === 'cleaning' || skillId === 'memory' || getEncounterType(skill.level) === 'miniboss';
    const actualDamage = isInstantDefeat ? skill.mobHealth : damage;
    return { damage, actualDamage, isInstantDefeat, defeats: skill.mobHealth - actualDamage <= 0 };
};

/**
 * Applies one successful hit to a skill.
 * @returns {{ skill: object, events: { defeated: null | { encounterType: string, mob: string },
 *   levelRestored: boolean, leveledUp: boolean, badges: { level: number, tier: number }[] } }}
 */
export const resolveHit = ({ skill, skillId, damage, actualDamage, isInstantDefeat, skillDifficulty, playerLevel }) => {
    const next = {
        ...skill,
        difficulty: skill.difficulty || 1,
        earnedBadges: [...(skill.earnedBadges || [])],
        mobHealth: skill.mobHealth - actualDamage,
    };
    const events = { defeated: null, levelRestored: false, leveledUp: false, badges: [] };
    const defeated = next.mobHealth <= 0;

    next.xp = skill.xp + xpForHit({ skill, damage, isInstantDefeat, skillDifficulty, playerLevel, defeated });
    if (!defeated) return { skill: next, events };

    const encounterType = getEncounterType(skill.level);
    events.defeated = { encounterType, mob: defeatedMob(skill, encounterType) };
    renewMobs(next, skill, skillId, encounterType);

    // A level lost on death comes back with the next defeat
    if (next.lostLevel) {
        next.level += 1;
        next.lostLevel = false;
        next.recoveryDifficulty = null;
        events.levelRestored = true;
    }

    const levelBefore = next.level;
    events.badges = levelUp(next, skill, skillId);
    events.leveledUp = next.level > levelBefore;

    next.mobMaxHealth = calculateMobHealth(next.difficulty);
    next.mobHealth = next.mobMaxHealth;
    if (!isBossLevel(next.level)) next.currentMob = getRandomMob(skill.currentMob);

    return { skill: next, events };
};

// A wrong answer against a boss heals it completely
export const healMob = (skill) => ({ ...skill, mobHealth: skill.mobMaxHealth });

// Death: one level lost (never below 1), won back on the next defeat, and an easier difficulty suggested
export const loseLevel = (skill) => ({
    ...skill,
    level: Math.max(1, skill.level - 1),
    lostLevel: skill.level > 1,
    recoveryDifficulty: Math.max(1, (skill.difficulty || 1) - 1),
});

/**
 * Applies one wrong answer. A boss heals completely, any other mob costs a heart.
 * The last heart costs a level and refills the hearts.
 * @param {{ skill: object | null, playerHealth: number }} state skill in battle, null outside a battle
 * @returns {{ skill: object | null, playerHealth: number, events: { bossHealed: boolean, died: boolean } }}
 */
export const resolveWrongAnswer = ({ skill, playerHealth }) => {
    if (skill && getEncounterType(skill.level) === 'boss') {
        return { skill: healMob(skill), playerHealth, events: { bossHealed: true, died: false } };
    }
    if (playerHealth > 1) {
        return { skill, playerHealth: playerHealth - 1, events: { bossHealed: false, died: false } };
    }
    return {
        skill: skill && loseLevel(skill),
        playerHealth: MAX_PLAYER_HEALTH,
        events: { bossHealed: false, died: true },
    };
};

// Stats after a defeat
export const recordDefeat = (stats, { encounterType, mob }) => {
    const next = { ...stats, battlesThisSession: (stats.battlesThisSession || 0) + 1 };
    if (encounterType === 'boss') {
        next.totalBossesDefeated = (stats.totalBossesDefeated || 0) + 1;
        next.uniqueBossesDefeated = addUniqueToArray(stats.uniqueBossesDefeated || [], mob);
    } else if (encounterType === 'miniboss') {
        next.totalMinibossesDefeated = (stats.totalMinibossesDefeated || 0) + 1;
        next.uniqueMinibossesDefeated = addUniqueToArray(stats.uniqueMinibossesDefeated || [], mob);
    } else {
        next.totalMobsDefeated = (stats.totalMobsDefeated || 0) + 1;
        next.uniqueMobsDefeated = addUniqueToArray(stats.uniqueMobsDefeated || [], mob);
    }
    return next;
};
