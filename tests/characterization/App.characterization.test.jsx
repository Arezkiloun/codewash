import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import App from '@/app/App';

// Renders the whole game: a loaded machine needs more than the default 5 s
vi.setConfig({ testTimeout: 15_000 });

// Golden master of what the game writes to localStorage on boot.
// Math.random and Date are frozen so the generated mobs, auras and login dates are stable.

const readStorage = () => Object.fromEntries(Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)]));

const bootWith = (entries = {}) => {
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
    render(<App />);
    return readStorage();
};

const savedProfile = (storage, id) => JSON.parse(storage[`heroSkills_v23_p${id}`]);

describe('App persistence on boot', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('creates a fresh profile 1 when the storage is empty', () => {
        const storage = bootWith();
        expect(storage).toMatchSnapshot();
    });

    it('does not warn when a fresh profile has no save yet', () => {
        // Fixed: JSON.parse(null).theme used to throw and log a misleading parse warning on every new profile
        bootWith();
        expect(console.warn).not.toHaveBeenCalled();
    });

    it('migrates the legacy heroSkills_v23 save of profile 1', () => {
        const legacy = { math: { level: 12, xp: 40 }, reading: { level: 3, xp: 0, difficulty: 2 } };
        const storage = bootWith({ heroSkills_v23: JSON.stringify(legacy) });
        const profile = savedProfile(storage, 1);
        expect(profile.skills.math).toMatchObject({ level: 12, xp: 40, difficulty: 1, earnedBadges: [] });
        expect(profile.skills.reading).toMatchObject({ level: 3, difficulty: 2 });
        // The legacy key is kept untouched
        expect(storage.heroSkills_v23).toBe(JSON.stringify(legacy));
        expect(profile).toMatchSnapshot();
    });

    it('prefers the per-profile key over the legacy key', () => {
        const storage = bootWith({
            heroSkills_v23: JSON.stringify({ math: { level: 99 } }),
            heroSkills_v23_p1: JSON.stringify({ skills: { math: { level: 5 } }, theme: 'kpop' }),
        });
        const profile = savedProfile(storage, 1);
        expect(profile.skills.math.level).toBe(5);
        expect(profile.theme).toBe('kpop');
    });

    it('falls back to a fresh profile when the save is corrupted', () => {
        const storage = bootWith({ heroSkills_v23_p1: '{not json' });
        const profile = savedProfile(storage, 1);
        expect(profile.skills.math).toMatchObject({ level: 1, xp: 0, difficulty: 1 });
        expect(profile.theme).toBe('minecraft');
        expect(console.warn).toHaveBeenCalledWith('Failed to parse saved skills:', expect.any(SyntaxError));
    });

    it('merges saved stats with the default stats', () => {
        const storage = bootWith({
            heroSkills_v23_p1: JSON.stringify({ skills: {}, theme: 'pokemon', stats: { totalDeaths: 4 } }),
        });
        const profile = savedProfile(storage, 1);
        expect(profile.theme).toBe('pokemon');
        expect(profile.stats.totalDeaths).toBe(4);
        expect(profile.stats.totalMobsDefeated).toBe(0);
    });

    it('loads the profile stored in currentProfile_v1', () => {
        const storage = bootWith({
            currentProfile_v1: '2',
            heroSkills_v23_p2: JSON.stringify({ skills: { writing: { level: 7 } }, theme: 'spy' }),
        });
        expect(storage.currentProfile_v1).toBe('2');
        expect(savedProfile(storage, 2).skills.writing.level).toBe(7);
        expect(storage.heroSkills_v23_p1).toBeUndefined();
        expect(storage.borderEffect_p2).toBe('solid');
    });

    it('keeps profile names, parent status and cosmetics', () => {
        const storage = bootWith({
            heroProfileNames_v1: JSON.stringify({ 1: 'Alice', 2: 'Bob', 3: 'Carol' }),
            heroParentStatus_v1: JSON.stringify({ 1: true, 2: false, 3: false }),
            borderEffect_p1: 'rainbow',
            borderColor_p1: '#00FF00',
        });
        expect(JSON.parse(storage.heroProfileNames_v1)).toEqual({ 1: 'Alice', 2: 'Bob', 3: 'Carol' });
        expect(JSON.parse(storage.heroParentStatus_v1)).toEqual({ 1: true, 2: false, 3: false });
        expect(storage.borderEffect_p1).toBe('rainbow');
        expect(storage.borderColor_p1).toBe('#00FF00');
    });
});
