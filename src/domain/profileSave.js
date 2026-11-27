// Reading a profile save: defaults for a new profile, upgrade of older save formats, summaries for the profile cards.
// Pure functions of the raw saved string, apart from the random mobs and auras picked for missing fields.

import { SKILL_DATA } from '../data/gameData';
import { calculateMobHealth, getRandomBoss, getRandomFriendlyMob, getRandomMiniboss, getRandomMob } from './gameUtils';
import { getRandomAura } from './mobDisplayUtils';
import { getDefaultStats } from './achievementUtils';
import { logger } from '../infra/logger';

export const DEFAULT_THEME = 'minecraft';

// Skills that do not use the boss and miniboss encounter cycle
const NO_ENCOUNTER_SKILLS = ['cleaning', 'memory'];

// Format of a profile save, written in its `version` field (C-03).
// 1 (saves without a version): skills at the root in the oldest saves, then under `skills`; the card mob in fields
//   named after the game (`readingMob`...).
// 2: `{ version, skills, theme, stats }`, one mob field per card (`currentMob`, `currentMobAura`, C-08).
export const SAVE_VERSION = 2;

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

// Version 1 kept the mob and aura of a card in fields named after its game
const LEGACY_CARD_MOB_FIELDS = {
    reading: { mob: 'readingMob', aura: 'readingMobAura' },
    math: { mob: 'mathMob', aura: 'mathMobAura' },
    writing: { mob: 'writingMob', aura: 'writingMobAura' },
    patterns: { mob: 'patternMob', aura: 'patternMobAura' },
};

// The card keeps the mob and aura it showed under the old field names
const moveCardMob = (skillId, skill) => {
    if (!isRecord(skill)) return skill;
    const next = { ...skill };
    const legacy = LEGACY_CARD_MOB_FIELDS[skillId];
    if (legacy && next[legacy.mob]) next.currentMob = next[legacy.mob];
    if (legacy && next[legacy.aura]) next.currentMobAura = next[legacy.aura];
    Object.values(LEGACY_CARD_MOB_FIELDS).forEach(({ mob, aura }) => {
        delete next[mob];
        delete next[aura];
    });
    return next;
};

// Version 1 → 2: skills under `skills`, one mob field per card
const toVersion2 = (save) => {
    // eslint-disable-next-line no-unused-vars -- `version` and `skills` are rebuilt below
    const { version, skills, theme, stats, ...rootSkills } = save;
    const saved = isRecord(skills) ? skills : rootSkills;
    const migrated = Object.fromEntries(Object.entries(saved).map(([id, skill]) => [id, moveCardMob(id, skill)]));
    return { version: 2, skills: migrated, theme, stats };
};

// Migration from each version to the next one
const MIGRATIONS = { 1: toVersion2 };

const versionOf = (save) => (Number.isInteger(save.version) && save.version >= 1 ? save.version : 1);

// Brings a parsed save to SAVE_VERSION, one version at a time. A save of a newer version is read as it is.
export const migrateSave = (save) => {
    let migrated = save;
    for (let version = versionOf(save); version < SAVE_VERSION; version += 1) {
        migrated = MIGRATIONS[version](migrated);
    }
    return migrated;
};

export const createInitialSkill = (skillId) => {
    const initialDifficulty = 1;
    return {
        level: 1,
        xp: 0,
        currentMob: getRandomMob(null),
        currentMobAura: getRandomAura(),
        difficulty: initialDifficulty, // Per-skill difficulty (1-7)
        earnedBadges: [], // Earned badge tier numbers (1-7)
        mobHealth: calculateMobHealth(initialDifficulty),
        mobMaxHealth: calculateMobHealth(initialDifficulty),
        lostLevel: false, // True if the player died and lost a level
        recoveryDifficulty: null, // Difficulty suggested to recover
        memoryMob: skillId === 'memory' ? getRandomFriendlyMob() : null,
        currentMiniboss: getRandomMiniboss(),
        currentBoss: getRandomBoss(),
        currentMinibossAura: getRandomAura(),
        currentBossAura: getRandomAura(),
    };
};

export const createInitialSkills = () => {
    const skills = {};
    SKILL_DATA.forEach((skill) => {
        skills[skill.id] = createInitialSkill(skill.id);
    });
    return skills;
};

// Fills the fields that older save formats do not have. Mutates and returns `skill`.
export const upgradeSkill = (skillId, skill) => {
    if (typeof skill.difficulty !== 'number') skill.difficulty = 1;
    if (!Array.isArray(skill.earnedBadges)) skill.earnedBadges = [];
    if (typeof skill.mobHealth !== 'number') {
        const diff = skill.difficulty || 1;
        skill.mobHealth = calculateMobHealth(diff);
        skill.mobMaxHealth = calculateMobHealth(diff);
    }
    if (typeof skill.lostLevel !== 'boolean') skill.lostLevel = false;
    if (skill.recoveryDifficulty === undefined) skill.recoveryDifficulty = null;
    if (skillId === 'memory' && !skill.memoryMob) skill.memoryMob = getRandomFriendlyMob();

    if (!skill.currentMob) skill.currentMob = getRandomMob(null);
    if (!skill.currentMobAura) skill.currentMobAura = getRandomAura();

    if (!NO_ENCOUNTER_SKILLS.includes(skillId)) {
        if (!skill.currentMiniboss) skill.currentMiniboss = getRandomMiniboss();
        if (!skill.currentBoss) skill.currentBoss = getRandomBoss();
        if (!skill.currentMinibossAura) skill.currentMinibossAura = getRandomAura();
        if (!skill.currentBossAura) skill.currentBossAura = getRandomAura();
    }
    return skill;
};

const MAX_DIFFICULTY = 7;

// Resets the values a corrupted or hand-edited save could break the game with. Mutates and returns `skill`.
export const sanitizeSkill = (skill) => {
    if (!Number.isInteger(skill.level) || skill.level < 1) skill.level = 1;
    if (!Number.isFinite(skill.xp) || skill.xp < 0) skill.xp = 0;
    if (!Number.isInteger(skill.difficulty) || skill.difficulty < 1 || skill.difficulty > MAX_DIFFICULTY) {
        skill.difficulty = 1;
    }
    return skill;
};

// Skills of a profile, from a save of any version. Entries that are not objects are ignored, invalid numbers are reset.
export const readSkills = (raw) => {
    const skills = createInitialSkills();
    try {
        if (raw) {
            const parsed = JSON.parse(raw);
            if (!isRecord(parsed)) {
                logger.warn('Ignored a saved profile that is not an object:', { value: parsed });
                return skills;
            }
            const data = migrateSave(parsed).skills;
            Object.keys(data).forEach((key) => {
                if (!isRecord(data[key])) return;
                skills[key] = sanitizeSkill(upgradeSkill(key, { ...skills[key], ...data[key] }));
            });
        }
    } catch (e) {
        logger.warn('Failed to parse saved skills:', e);
    }
    return skills;
};

export const readTheme = (raw) => {
    if (!raw) return DEFAULT_THEME;
    try {
        return JSON.parse(raw).theme || DEFAULT_THEME;
    } catch (e) {
        logger.warn('Failed to parse theme:', e);
    }
    return DEFAULT_THEME;
};

// Saved stats merged with the defaults, so stats added after the save exist
export const readStats = (raw) => {
    if (!raw) return getDefaultStats();
    try {
        const data = JSON.parse(raw);
        if (data.stats) return { ...getDefaultStats(), ...data.stats };
    } catch (e) {
        logger.warn('Failed to parse stats:', e);
    }
    return getDefaultStats();
};

export const summarizeLevels = (skills) => {
    let totalLevel = 0;
    let highestLevel = 0;
    Object.values(skills).forEach((s) => {
        if (s && typeof s.level === 'number') {
            totalLevel += s.level;
            if (s.level > highestLevel) highestLevel = s.level;
        }
    });
    return { totalLevel, highestLevel };
};

// Summary shown on the card of a profile that is not loaded, or null when it has no save
export const readProfileSummary = (raw) => {
    if (!raw) return null;
    try {
        const { skills, theme } = migrateSave(JSON.parse(raw));
        return { ...summarizeLevels(skills), skills, theme: theme || DEFAULT_THEME };
    } catch (e) {
        logger.warn('Failed to parse profile stats:', e);
        return null;
    }
};
