import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '@/app/App';

// Renders the whole game: a loaded machine needs more than the default 5 s
vi.setConfig({ testTimeout: 15_000 });

// Golden master of a math battle, driven through the UI like a player would.
// Math.random, Date and timers are frozen so mobs, damage and XP are stable.

const profile = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'));
const math = () => profile().skills.math;

const seed = (skills, stats = {}) =>
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills, theme: 'minecraft', stats }));

const startMathBattle = ({ strict = false } = {}) => {
    render(
        strict ? (
            <StrictMode>
                <App />
            </StrictMode>
        ) : (
            <App />
        ),
    );
    act(() => fireEvent.click(screen.getByRole('button', { name: /calculate!/i })));
};

const answer = () => {
    const question = screen.getByText(/= \?$/).textContent.replace(' = ?', '');
    return String(Function(`return ${question.replace(/×/g, '*').replace(/÷/g, '/')}`)());
};

const type = (value) => {
    act(() => fireEvent.change(document.querySelector('input[inputmode="numeric"]'), { target: { value } }));
};

const hit = () => type(answer());

const miss = () => {
    const right = answer();
    type(right === '1'.repeat(right.length) ? '2'.repeat(right.length) : '1'.repeat(right.length));
    act(() => vi.advanceTimersByTime(600));
};

describe('App math battle', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.spyOn(console, 'log').mockImplementation(() => {});
        window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
        window.HTMLMediaElement.prototype.pause = vi.fn();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('damages the mob and awards partial XP on a right answer', () => {
        startMathBattle();
        hit();
        expect(math()).toMatchObject({ level: 1, mobHealth: 48, mobMaxHealth: 60, xp: 20 });
    });

    it('levels up and counts the kill after five right answers', () => {
        startMathBattle();
        for (let i = 0; i < 5; i++) hit();
        expect(math()).toMatchObject({ level: 2, xp: 0, mobHealth: 60, difficulty: 1 });
        expect(profile().stats).toMatchObject({ totalMobsDefeated: 1, battlesThisSession: 1 });
        expect(profile().stats.uniqueMobsDefeated).toHaveLength(1);
    });

    it('kills the player after ten wrong answers and keeps level 1', () => {
        startMathBattle();
        for (let i = 0; i < 10; i++) miss();
        expect(math()).toMatchObject({ level: 1, lostLevel: false, recoveryDifficulty: 1 });
        expect(profile().stats.totalDeaths).toBe(1);
    });

    it('drops a level on death and restores it on the next kill', () => {
        seed({ math: { level: 5, xp: 0, difficulty: 2 } });
        startMathBattle();
        for (let i = 0; i < 10; i++) miss();
        expect(math()).toMatchObject({ level: 4, lostLevel: true, recoveryDifficulty: 1 });

        act(() => vi.advanceTimersByTime(2000));
        act(() => fireEvent.click(screen.getByRole('button', { name: /calculate!/i })));
        for (let i = 0; i < 5; i++) hit();
        // The restored level stacks with the level ups earned by the kill at difficulty 2
        expect(math()).toMatchObject({ level: 7, xp: 323, lostLevel: false, recoveryDifficulty: null });
    });

    it('fully heals a boss on a wrong answer', () => {
        seed({ math: { level: 20, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 } });
        startMathBattle();
        hit();
        expect(math().mobHealth).toBe(48);
        miss();
        expect(math().mobHealth).toBe(60);
        expect(profile().stats.totalDeaths || 0).toBe(0);
    });

    it('raises the difficulty and awards a badge when a boss is defeated', () => {
        seed({ math: { level: 20, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 } });
        startMathBattle();
        for (let i = 0; i < 5; i++) hit();
        expect(math()).toMatchObject({ level: 21, difficulty: 2, earnedBadges: [1], mobMaxHealth: 180 });
        expect(profile().stats).toMatchObject({ totalBossesDefeated: 1 });
        expect(math()).toMatchSnapshot();
    });

    // Strict mode runs state updaters twice, as `npm run dev` does (C-23)
    it('counts a kill and a death once in strict mode', () => {
        startMathBattle({ strict: true });
        for (let i = 0; i < 5; i++) hit();
        expect(profile().stats).toMatchObject({ totalMobsDefeated: 1, battlesThisSession: 1 });
        for (let i = 0; i < 10; i++) miss();
        expect(profile().stats.totalDeaths).toBe(1);
        expect(math()).toMatchObject({ level: 1, lostLevel: true });
    });

    it('defeats a miniboss in one hit', () => {
        seed({ math: { level: 10, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 } });
        startMathBattle();
        hit();
        expect(math()).toMatchObject({ level: 11 });
        expect(profile().stats).toMatchObject({ totalMinibossesDefeated: 1 });
    });
});
