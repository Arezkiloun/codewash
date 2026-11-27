import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '@/app/App';
import { getReadingWord } from '@/domain/gameUtils';

// Renders the whole game: a loaded machine needs more than the default 5 s
vi.setConfig({ testTimeout: 15_000 });

// Golden master of a reading battle, driven through a fake speech recognition.
// Math.random is frozen at 0, so every challenge asks for the same word.

const profile = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'));
const reading = () => profile().skills.reading;

const seed = (skills) =>
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills, theme: 'minecraft', stats: {} }));

let recognition;

class FakeSpeechRecognition {
    constructor() {
        recognition = this;
    }
    start() {
        this.onstart?.();
    }
    stop() {}
}

const startReadingBattle = () => {
    render(<App />);
    act(() => fireEvent.click(screen.getByRole('button', { name: /enchant!/i })));
};

const say = (transcript) => act(() => recognition.onresult({ results: [[{ transcript }]] }));
const sayRight = () => say(getReadingWord(1));
const sayWrong = () => say('WRONG WORD');

// Two results handled before React renders again, as happens when the recognition is quick
const sayTwice = (transcript) =>
    act(() => {
        recognition.onresult({ results: [[{ transcript }]] });
        recognition.onresult({ results: [[{ transcript }]] });
    });

describe('App reading battle', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.spyOn(console, 'log').mockImplementation(() => {});
        window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
        window.HTMLMediaElement.prototype.pause = vi.fn();
        window.webkitSpeechRecognition = FakeSpeechRecognition;
    });

    afterEach(() => {
        delete window.webkitSpeechRecognition;
        recognition = undefined;
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('defeats the mob after five words read right', () => {
        startReadingBattle();
        for (let i = 0; i < 5; i++) sayRight();
        expect(reading()).toMatchObject({ level: 2, xp: 0, mobHealth: 60 });
        expect(profile().stats).toMatchObject({ totalMobsDefeated: 1, battlesThisSession: 1 });
    });

    // Fixed by C-25: the end callback used to read the battle of the render where listening started, which had none
    it('listens again when the recognition stops by itself during the battle', () => {
        startReadingBattle();
        const first = recognition;
        act(() => {
            first.onend();
            vi.advanceTimersByTime(100);
        });
        expect(recognition).not.toBe(first);
        sayRight();
        expect(reading().mobHealth).toBe(48);
    });

    // Fixed by C-24: the voice callback used to see no battle, so the boss kept its damage
    it('fully heals a boss on a word read wrong', () => {
        seed({ reading: { level: 20, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 } });
        startReadingBattle();
        sayRight();
        expect(reading().mobHealth).toBe(48);
        sayWrong();
        expect(reading().mobHealth).toBe(60);
    });

    // Fixed by C-24: the voice callback used to see no battle, so no level was lost
    it('drops a level when the player dies', () => {
        seed({ reading: { level: 5, xp: 0, difficulty: 1 } });
        startReadingBattle();
        for (let i = 0; i < 10; i++) sayWrong();
        expect(profile().stats.totalDeaths).toBe(1);
        expect(reading()).toMatchObject({ level: 4, lostLevel: true, recoveryDifficulty: 1 });
    });

    it('counts both hits of two words read right before the next render', () => {
        startReadingBattle();
        sayTwice(getReadingWord(1));
        expect(reading().mobHealth).toBe(36);
    });

    it('counts both hearts of two words read wrong before the next render', () => {
        startReadingBattle();
        sayTwice('WRONG WORD');
        for (let i = 0; i < 8; i++) sayWrong();
        expect(profile().stats.totalDeaths).toBe(1);
    });
});
