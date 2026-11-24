import { useLayoutEffect, useRef, useState } from 'react';
import { BASE_ASSETS, SKILL_DATA } from '../data/gameData';
import { generateMathProblem, getEncounterType, getReadingWord, getWordForDifficulty } from '../domain/gameUtils';
import { MAX_PLAYER_HEALTH, planHit, recordDefeat, resolveHit, resolveWrongAnswer } from '../domain/combat';
import {
    playClick,
    playDeath,
    playFail,
    playLevelUp,
    playMobDeath,
    playMobHurt,
    playNotification,
    playSuccessfulHit,
} from '../infra/soundManager';
import { useVoice } from './useVoice';
import { random } from '../infra/random';

// Boss healing animation duration (ms)
const BOSS_HEALING_ANIMATION_DURATION = 600;

export const generateChallenge = (type, diff) => {
    // Math: Use difficulty-based problem generation
    if (type === 'math') {
        return generateMathProblem(diff);
    }
    // Patterns: Simon Says - no challenge data needed, handled in SkillCard
    if (type === 'patterns') {
        return { type: 'patterns', question: 'Simon Says!', answer: 'WIN' };
    }
    // Reading: Use difficulty-based word selection
    if (type === 'reading') {
        const word = getReadingWord(diff);
        return { type, question: word, answer: word };
    }
    // Writing: Use difficulty-based word selection from comprehensive index
    if (type === 'writing') {
        const wordData = getWordForDifficulty(diff);
        // Use displayName in uppercase for the answer (handles multi-word items with spaces)
        const answer = wordData.displayName.toUpperCase();
        return {
            type,
            question: 'Spell it!',
            answer,
            images: [wordData.image],
            displayName: wordData.displayName,
        };
    }
    // Memory: No specific challenge data, handled in SkillCard
    if (type === 'memory') return { type: 'memory', question: 'Find Pairs!', answer: 'WIN' };
    // Cleaning: Manual task
    return { type: 'manual', question: 'Task Complete?', answer: 'yes' };
};

/**
 * Battle state: hearts, current battle and challenge, answers, and the voice of the reading battle.
 * @param {object} options
 * @param {object} options.skills - Skills of the current profile
 * @param {Function} options.setSkills - Skills setter of the current profile
 * @param {(change: Function, newSkills?: object) => void} options.updateStats - Applies a stats change
 * @param {() => void} options.startBGM - Starts the music on the first battle
 * @param {(loot: object) => void} options.showLoot - Shows a reward notification
 */
export const useBattle = ({ skills, setSkills, updateStats, startBGM, showLoot }) => {
    const [playerHealth, setPlayerHealth] = useState(MAX_PLAYER_HEALTH);
    const [battlingSkillId, setBattlingSkillId] = useState(null);
    // Challenge difficulty set when the battle starts, kept for the whole battle
    const [battleDifficulty, setBattleDifficulty] = useState(null);
    const [challengeData, setChallengeData] = useState(null);
    const [damageNumbers, setDamageNumbers] = useState([]);
    const [showDeathOverlay, setShowDeathOverlay] = useState(false);
    const [showLevelRestored, setShowLevelRestored] = useState(false);
    const [bossHealing, setBossHealing] = useState(null); // skillId of boss being healed
    const damageIdRef = useRef(0); // Counter for generating unique damage number IDs

    // State as the answers left it, ahead of the next render: two answers handled
    // before React renders again (quick voice results) must both count
    const latest = useRef({ skills, playerHealth, battlingSkillId, challengeData });
    useLayoutEffect(() => {
        latest.current = { skills, playerHealth, battlingSkillId, challengeData };
    });

    const voice = useVoice({
        getChallenge: () => latest.current.challengeData,
        getBattle: () => latest.current.battlingSkillId,
        onAnswer: (skillId, isWrong) => handleSuccessHit(skillId, isWrong),
    });

    const applySkill = (skillId, skill) => {
        latest.current = { ...latest.current, skills: { ...latest.current.skills, [skillId]: skill } };
        setSkills((prev) => ({ ...prev, [skillId]: skill }));
    };

    const applyHealth = (health) => {
        latest.current = { ...latest.current, playerHealth: health };
        setPlayerHealth(health);
    };

    // Wrong answer: heals a boss, otherwise costs a heart, and a level on death
    const handleWrongAnswer = () => {
        const skill = battlingSkillId ? latest.current.skills[battlingSkillId] : null;
        const {
            skill: next,
            playerHealth: health,
            events,
        } = resolveWrongAnswer({ skill, playerHealth: latest.current.playerHealth });
        if (next !== skill) applySkill(battlingSkillId, next);
        applyHealth(health);

        if (events.bossHealed) {
            setBossHealing(battlingSkillId);
            setTimeout(() => setBossHealing(null), BOSS_HEALING_ANIMATION_DURATION);
        }
        if (!events.died) {
            playFail();
            return;
        }

        playDeath();
        setShowDeathOverlay(true);
        updateStats((prevStats) => ({ ...prevStats, totalDeaths: (prevStats.totalDeaths || 0) + 1 }));

        // End battle after short delay
        setTimeout(() => {
            setBattlingSkillId(null);
            setShowDeathOverlay(false);
        }, 2000);
    };

    const handleRightAnswer = (skillId) => {
        if (!skillId) return;
        const skillConfig = SKILL_DATA.find((s) => s.id === skillId);
        const currentSkills = latest.current.skills;
        const currentSkillState = currentSkills[skillId];
        const skillDifficulty = currentSkillState.difficulty || 1;
        const playerLevel = currentSkillState.level;
        const currentMobName = currentSkillState.currentMob;
        const { damage, actualDamage, isInstantDefeat, defeats: willDefeatMob } = planHit(currentSkillState, skillId);

        // Show damage numbers and play sounds
        if (skillConfig.id !== 'memory') {
            const id = ++damageIdRef.current;
            setDamageNumbers((prev) => [
                ...prev,
                { id, skillId, val: actualDamage, x: random.float() * 100 - 50, y: random.float() * 50 - 25 },
            ]);
            setTimeout(() => setDamageNumbers((prev) => prev.filter((n) => n.id !== id)), 800);

            // Play mob hurt or death sound based on if mob is defeated
            if (willDefeatMob) {
                playMobDeath(currentMobName);
            } else {
                playMobHurt(currentMobName);
            }

            // Play successful hit UI sound
            playSuccessfulHit();
        }

        const { skill: next, events } = resolveHit({
            skill: currentSkillState,
            skillId,
            damage,
            actualDamage,
            isInstantDefeat,
            skillDifficulty,
            playerLevel,
        });
        applySkill(skillId, next);

        if (events.defeated) {
            updateStats((prevStats) => recordDefeat(prevStats, events.defeated), {
                ...currentSkills,
                [skillId]: { ...currentSkillState, level: next.level },
            });
        }

        if (events.levelRestored) {
            setShowLevelRestored(true);
            setTimeout(() => setShowLevelRestored(false), 2000);
            playNotification();
        }

        // Badge notification for each boss defeated
        events.badges.forEach(({ level }) => {
            showLoot({
                level,
                skillName: skillConfig.fantasyName,
                item: 'New Rank!',
                img: BASE_ASSETS.badges.Wood,
            });
            playNotification();
        });

        if (events.leveledUp) playLevelUp();

        // Generate next challenge for continuous gameplay
        if (skillConfig.hasChallenge && skillConfig.id !== 'memory') {
            // Use the stored battle difficulty for consistent challenge generation throughout the battle
            // This ensures bosses don't change difficulty mid-fight and miniboss difficulty+1 is maintained
            const challengeDiff = battleDifficulty || skillDifficulty;
            setChallengeData(generateChallenge(skillConfig.challengeType, challengeDiff));
            // Clear spokenText for reading challenges to prevent stale text from triggering false damage
            if (skillConfig.challengeType === 'reading') {
                voice.setSpokenText('');
            }
        } else if (skillConfig.id === 'memory') {
            setBattlingSkillId(null);
            setBattleDifficulty(null);
        }
    };

    const handleSuccessHit = (skillId, isWrong) => {
        if (isWrong === 'WRONG') handleWrongAnswer();
        else handleRightAnswer(skillId);
    };

    const startBattle = (id) => {
        const skill = SKILL_DATA.find((s) => s.id === id);
        setBattlingSkillId(id);
        // Use the skill's current difficulty setting
        const currentDiff = skills[id].difficulty || 1;
        const playerLevel = skills[id].level;

        // For miniboss encounters, use difficulty+1 for content (capped at 7)
        const encounterType = getEncounterType(playerLevel);
        const challengeDiff = encounterType === 'miniboss' ? Math.min(7, currentDiff + 1) : currentDiff;

        // Store the battle's challenge difficulty so it remains consistent throughout the battle
        setBattleDifficulty(challengeDiff);

        setChallengeData(generateChallenge(skill.challengeType, challengeDiff));
        playClick();
        startBGM(); // Start BGM on first battle (user interaction)
        if (skill.challengeType === 'reading' && window.webkitSpeechRecognition) voice.startListening(id);
    };

    const endBattle = () => {
        console.log('[Battle] Ending battle, cleaning up speech recognition');
        setBattlingSkillId(null);
        setBattleDifficulty(null);
        setChallengeData(null);
        voice.stopListening();
        playClick();
    };

    return {
        playerHealth,
        battlingSkillId,
        challengeData,
        damageNumbers,
        showDeathOverlay,
        showLevelRestored,
        bossHealing,
        isListening: voice.isListening,
        spokenText: voice.spokenText,
        toggleListening: voice.toggleListening,
        handleSuccessHit,
        startBattle,
        endBattle,
    };
};
