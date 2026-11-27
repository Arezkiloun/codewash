// Reading a profile save: defaults for a new profile, upgrade of older save formats, summaries for the profile cards.
// Pure functions of the raw saved string, apart from the random mobs and auras picked for missing fields.

import { SKILL_DATA } from '../data/gameData';
import { calculateMobHealth, getRandomBoss, getRandomFriendlyMob, getRandomMiniboss, getRandomMob } from './gameUtils';
import { getRandomAura } from './mobDisplayUtils';
import { getDefaultStats } from './achievementUtils';

export const DEFAULT_THEME = 'minecraft';

// Skills that do not use the boss and miniboss encounter cycle
const NO_ENCOUNTER_SKILLS = ['cleaning', 'memory'];

// Saves before C-08 kept the mob and aura of a card in fields named after its game
const LEGACY_CARD_MOB_FIELDS = {
    reading: { mob: 'readingMob', aura: 'readingMobAura' },
    math: { mob: 'mathMob', aura: 'mathMobAura' },
    writing: { mob: 'writingMob', aura: 'writingMobAura' },
    patterns: { mob: 'patternMob', aura: 'patternMobAura' },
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

    // The card keeps the mob and aura it showed under the old field names
    const legacy = LEGACY_CARD_MOB_FIELDS[skillId];
    if (legacy && skill[legacy.mob]) skill.currentMob = skill[legacy.mob];
    if (legacy && skill[legacy.aura]) skill.currentMobAura = skill[legacy.aura];
    Object.values(LEGACY_CARD_MOB_FIELDS).forEach(({ mob, aura }) => {
        delete skill[mob];
        delete skill[aura];
    });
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

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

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

// Skills of a profile. Old saves store the skills at the root, newer ones under `skills`.
// Entries that are not objects are ignored, invalid numbers are reset.
export const readSkills = (raw) => {
    const skills = createInitialSkills();
    try {
        if (raw) {
            const parsed = JSON.parse(raw);
            if (!isRecord(parsed)) {
                console.warn('Ignored a saved profile that is not an object:', parsed);
                return skills;
            }
            const data = isRecord(parsed.skills) ? parsed.skills : parsed;
            Object.keys(data).forEach((key) => {
                if (!isRecord(data[key])) return;
                skills[key] = sanitizeSkill(upgradeSkill(key, { ...skills[key], ...data[key] }));
            });
        }
    } catch (e) {
        console.warn('Failed to parse saved skills:', e);
    }
    return skills;
};

export const readTheme = (raw) => {
    if (!raw) return DEFAULT_THEME;
    try {
        return JSON.parse(raw).theme || DEFAULT_THEME;
    } catch (e) {
        console.warn('Failed to parse theme:', e);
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
        console.warn('Failed to parse stats:', e);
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
        const data = JSON.parse(raw);
        const skills = data.skills || data;
        return { ...summarizeLevels(skills), skills, theme: data.theme || DEFAULT_THEME };
    } catch (e) {
        console.warn('Failed to parse profile stats:', e);
        return null;
    }
};
