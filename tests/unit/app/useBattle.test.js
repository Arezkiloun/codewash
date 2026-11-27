import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { generateChallenge, useBattle } from '@/app/useBattle';
import { MIC_OFF_TEXT } from '@/app/useVoice';
import { createInitialSkills } from '@/domain/profileSave';
import { getReadingWord } from '@/domain/gameUtils';
import { MAX_PLAYER_HEALTH } from '@/domain/combat';

vi.mock('@/infra/soundManager', () => ({
    playClick: vi.fn(),
    playDeath: vi.fn(),
    playFail: vi.fn(),
    playLevelUp: vi.fn(),
    playMobDeath: vi.fn(),
    playMobHurt: vi.fn(),
    playNotification: vi.fn(),
    playSuccessfulHit: vi.fn(),
}));

class FakeSpeechRecognition {
    start() {
        this.onstart?.();
    }
    stop() {}
}

const setup = (overrides = {}) => {
    const initial = createInitialSkills();
    Object.entries(overrides).forEach(([id, skill]) => Object.assign(initial[id], skill));
    const updateStats = vi.fn();
    const startBGM = vi.fn();
    const showLoot = vi.fn();
    const hook = renderHook(() => {
        const [skills, setSkills] = useState(initial);
        return { skills, ...useBattle({ skills, setSkills, updateStats, startBGM, showLoot }) };
    });
    return { ...hook, updateStats, startBGM, showLoot };
};

const answer = (result, skillId, isWrong) => act(() => result.current.handleSuccessHit(skillId, isWrong));

describe('generateChallenge', () => {
    beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0));
    afterEach(() => vi.restoreAllMocks());

    it('builds a challenge for each game', () => {
        expect(generateChallenge('math', 1)).toMatchObject({ type: 'math' });
        expect(generateChallenge('reading', 1)).toEqual({
            type: 'reading',
            question: getReadingWord(1),
            answer: getReadingWord(1),
        });
        expect(generateChallenge('writing', 1)).toMatchObject({ type: 'writing', question: 'Spell it!' });
        expect(generateChallenge('patterns', 1)).toEqual({ type: 'patterns', question: 'Simon Says!', answer: 'WIN' });
        expect(generateChallenge('memory', 1)).toEqual({ type: 'memory', question: 'Find Pairs!', answer: 'WIN' });
        expect(generateChallenge('cleaning', 1)).toEqual({ type: 'manual', question: 'Task Complete?', answer: 'yes' });
    });

    it('spells the writing answer in capitals', () => {
        const challenge = generateChallenge('writing', 1);
        expect(challenge.answer).toBe(challenge.displayName.toUpperCase());
    });
});

describe('useBattle', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        delete window.webkitSpeechRecognition;
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('starts a battle with a challenge and the music, without the mic outside reading', () => {
        const { result, startBGM } = setup();
        act(() => result.current.startBattle('math'));
        expect(result.current.battlingSkillId).toBe('math');
        expect(result.current.challengeData).toMatchObject({ type: 'math' });
        expect(startBGM).toHaveBeenCalled();
        expect(result.current.isListening).toBe(false);
    });

    it('asks a miniboss for words one difficulty higher', () => {
        const { result } = setup({ reading: { level: 10, difficulty: 1 } });
        act(() => result.current.startBattle('reading'));
        expect(result.current.challengeData.answer).toBe(getReadingWord(2));
    });

    it('listens during a reading battle and stops when it ends', () => {
        window.webkitSpeechRecognition = FakeSpeechRecognition;
        const { result } = setup();
        act(() => result.current.startBattle('reading'));
        expect(result.current.isListening).toBe(true);
        act(() => result.current.endBattle());
        expect(result.current).toMatchObject({
            battlingSkillId: null,
            challengeData: null,
            isListening: false,
            spokenText: MIC_OFF_TEXT,
        });
    });

    it('turns the mic off and on with the button', () => {
        window.webkitSpeechRecognition = FakeSpeechRecognition;
        const { result } = setup();
        act(() => result.current.startBattle('reading'));
        act(() => result.current.toggleListening('reading'));
        expect(result.current.isListening).toBe(false);
        act(() => result.current.toggleListening('reading'));
        expect(result.current.isListening).toBe(true);
    });

    it('hits the mob on a right answer and shows the damage for a moment', () => {
        const { result } = setup();
        act(() => result.current.startBattle('math'));
        const before = result.current.skills.math.mobHealth;
        answer(result, 'math');
        expect(result.current.skills.math.mobHealth).toBeLessThan(before);
        expect(result.current.damageNumbers).toHaveLength(1);
        act(() => vi.advanceTimersByTime(800));
        expect(result.current.damageNumbers).toHaveLength(0);
    });

    it('ignores a right answer without a skill', () => {
        const { result } = setup();
        const before = result.current.skills;
        answer(result, null);
        expect(result.current.skills).toBe(before);
    });

    it('records the defeat in the stats with the new level', () => {
        const { result, updateStats } = setup({ math: { mobHealth: 1, xp: 10_000 } });
        act(() => result.current.startBattle('math'));
        answer(result, 'math');
        expect(updateStats).toHaveBeenCalledTimes(1);
        const [change, newSkills] = updateStats.mock.calls[0];
        expect(change({ totalMobsDefeated: 0 }).totalMobsDefeated).toBe(1);
        expect(newSkills.math.level).toBe(result.current.skills.math.level);
    });

    it('shows a new rank when a boss is defeated', () => {
        const { result, showLoot } = setup({ math: { level: 20, mobHealth: 1, xp: 10_000 } });
        act(() => result.current.startBattle('math'));
        answer(result, 'math');
        expect(showLoot).toHaveBeenCalledWith(expect.objectContaining({ level: 20, item: 'New Rank!' }));
    });

    it('shows the level restored after a defeat that wins a lost level back', () => {
        const { result } = setup({ math: { level: 4, lostLevel: true, mobHealth: 1 } });
        act(() => result.current.startBattle('math'));
        answer(result, 'math');
        expect(result.current.showLevelRestored).toBe(true);
        act(() => vi.advanceTimersByTime(2000));
        expect(result.current.showLevelRestored).toBe(false);
    });

    it('ends the memory battle on a win, without damage numbers', () => {
        const { result } = setup();
        act(() => result.current.startBattle('memory'));
        answer(result, 'memory');
        expect(result.current.battlingSkillId).toBeNull();
        expect(result.current.damageNumbers).toHaveLength(0);
    });

    it('counts a perfect memory game for the Perfectionist achievement', () => {
        const { result, updateStats } = setup();
        act(() => result.current.startBattle('memory'));
        answer(result, 'memory', 'PERFECT');
        const [change] = updateStats.mock.calls[0];
        expect(change({ perfectMemoryGames: 0 }).perfectMemoryGames).toBe(1);
        expect(result.current.battlingSkillId).toBeNull();
    });

    it('does not count a memory game won with a miss as perfect', () => {
        const { result, updateStats } = setup();
        act(() => result.current.startBattle('memory'));
        answer(result, 'memory', 'WIN');
        updateStats.mock.calls.forEach(([change]) => expect(change({}).perfectMemoryGames).toBeUndefined());
    });

    it('takes a heart on a wrong answer', () => {
        const { result } = setup();
        act(() => result.current.startBattle('math'));
        answer(result, 'math', 'WRONG');
        expect(result.current.playerHealth).toBe(MAX_PLAYER_HEALTH - 1);
    });

    it('heals a boss on a wrong answer, with a short animation', () => {
        const { result } = setup({ math: { level: 20, mobHealth: 1 } });
        act(() => result.current.startBattle('math'));
        answer(result, 'math', 'WRONG');
        expect(result.current.skills.math.mobHealth).toBe(result.current.skills.math.mobMaxHealth);
        expect(result.current.bossHealing).toBe('math');
        act(() => vi.advanceTimersByTime(600));
        expect(result.current.bossHealing).toBeNull();
    });

    it('counts a death, drops a level, then ends the battle', () => {
        const { result, updateStats } = setup({ math: { level: 5 } });
        act(() => result.current.startBattle('math'));
        for (let i = 0; i < MAX_PLAYER_HEALTH; i++) answer(result, 'math', 'WRONG');
        expect(result.current.showDeathOverlay).toBe(true);
        expect(result.current.skills.math.level).toBe(4);
        expect(result.current.playerHealth).toBe(MAX_PLAYER_HEALTH);
        expect(updateStats.mock.calls[0][0]({}).totalDeaths).toBe(1);
        act(() => vi.advanceTimersByTime(2000));
        expect(result.current).toMatchObject({ battlingSkillId: null, showDeathOverlay: false });
    });
});
