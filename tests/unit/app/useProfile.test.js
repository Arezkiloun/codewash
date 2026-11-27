import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import process from 'node:process';
import { act, renderHook } from '@testing-library/react';
import { useProfile } from '@/app/useProfile';
import { STORAGE_KEYS } from '@/infra/storage';
import { SAVE_VERSION, createInitialSkill } from '@/domain/profileSave';

const saved = (key) => JSON.parse(localStorage.getItem(key));
const saveOf = (profileId) => saved(STORAGE_KEYS.profileSave(profileId));

const seed = (profileId, { skills = {}, theme = 'minecraft', stats = {} } = {}) =>
    localStorage.setItem(STORAGE_KEYS.profileSave(profileId), JSON.stringify({ skills, theme, stats }));

const mathAt = (level) => ({ math: { ...createInitialSkill('math'), level } });

describe('useProfile', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        vi.spyOn(Math, 'random').mockReturnValue(0);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('starts on profile 1 with default names, cosmetics and no parent verified', () => {
        const { result } = renderHook(() => useProfile());
        expect(result.current).toMatchObject({
            currentProfile: 1,
            profileNames: { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' },
            parentStatus: { 1: false, 2: false, 3: false },
            selectedBorder: 'solid',
            borderColor: '#FFD700',
        });
        expect(result.current.skills.math.level).toBe(1);
    });

    it('loads the saved profile with its skills, stats and cosmetics', () => {
        localStorage.setItem(STORAGE_KEYS.currentProfile, '2');
        localStorage.setItem(STORAGE_KEYS.borderEffect(2), 'rainbow');
        localStorage.setItem(STORAGE_KEYS.borderColor(2), '#000000');
        seed(2, { skills: mathAt(7), stats: { totalDeaths: 3 } });

        const { result } = renderHook(() => useProfile());
        expect(result.current).toMatchObject({ currentProfile: 2, selectedBorder: 'rainbow', borderColor: '#000000' });
        expect(result.current.skills.math.level).toBe(7);
        expect(result.current.stats.totalDeaths).toBe(3);
    });

    it("records today's login once", () => {
        const { result, rerender } = renderHook(() => useProfile());
        rerender();
        expect(result.current.stats.loginDates).toEqual(['2026-01-15']);
        expect(saveOf(1).stats.loginDates).toEqual(['2026-01-15']);
    });

    // C-16: playing at 00:30 in France counts for the new day
    it('records the local day of the login', () => {
        const systemTimeZone = process.env.TZ;
        process.env.TZ = 'Europe/Paris';
        vi.setSystemTime(new Date('2026-01-15T23:30:00Z'));
        const { result } = renderHook(() => useProfile());
        process.env.TZ = systemTimeZone;
        expect(result.current.stats.loginDates).toEqual(['2026-01-16']);
    });

    // C-03: every save says its format
    it('saves the format version with the profile', () => {
        renderHook(() => useProfile());
        expect(saveOf(1)).toMatchObject({ version: SAVE_VERSION, theme: 'minecraft' });
    });

    it('does not record a login already saved for today', () => {
        seed(1, { stats: { loginDates: ['2026-01-15'] } });
        const { result } = renderHook(() => useProfile());
        expect(result.current.stats.loginDates).toEqual(['2026-01-15']);
    });

    it('saves every change of the loaded profile', () => {
        const { result } = renderHook(() => useProfile());
        act(() => {
            result.current.setSkills((prev) => ({ ...prev, math: { ...prev.math, level: 4 } }));
            result.current.setActiveTheme('pokemon');
            result.current.setSelectedBorder('rainbow');
        });
        expect(saveOf(1)).toMatchObject({ theme: 'pokemon', skills: { math: { level: 4 } } });
        expect(localStorage.getItem(STORAGE_KEYS.borderEffect(1))).toBe('rainbow');
    });

    it('switches to another profile with its own save and cosmetics', () => {
        seed(2, { skills: mathAt(9), stats: { totalDeaths: 5 } });
        localStorage.setItem(STORAGE_KEYS.borderEffect(2), 'rainbow');
        const { result } = renderHook(() => useProfile());

        act(() => result.current.switchProfile(2));
        expect(result.current).toMatchObject({ currentProfile: 2, selectedBorder: 'rainbow', borderColor: '#FFD700' });
        expect(result.current.skills.math.level).toBe(9);
        expect(result.current.stats.totalDeaths).toBe(5);
        expect(localStorage.getItem(STORAGE_KEYS.currentProfile)).toBe('2');
        expect(saveOf(1).skills.math.level).toBe(1);
    });

    it('renames a profile', () => {
        const { result } = renderHook(() => useProfile());
        act(() => result.current.renameProfile(3, 'Zoe'));
        expect(saved(STORAGE_KEYS.profileNames)[3]).toBe('Zoe');
    });

    it('maxes out every skill when the parent of the loaded profile is verified', () => {
        const { result } = renderHook(() => useProfile());
        act(() => result.current.verifyParent(1, true));
        expect(saved(STORAGE_KEYS.parentStatus)[1]).toBe(true);
        Object.values(result.current.skills).forEach((skill) =>
            expect(skill).toMatchObject({ level: 200, difficulty: 7, earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8] }),
        );
    });

    it('leaves the skills alone when another profile gets verified', () => {
        const { result } = renderHook(() => useProfile());
        act(() => result.current.verifyParent(2, true));
        expect(saved(STORAGE_KEYS.parentStatus)[2]).toBe(true);
        expect(result.current.skills.math.level).toBe(1);
    });

    it('erases the save, name and parent status of the loaded profile only', () => {
        seed(1, { skills: mathAt(9) });
        seed(2, { skills: mathAt(4) });
        localStorage.setItem(STORAGE_KEYS.profileNames, JSON.stringify({ 1: 'Ana', 2: 'Bo', 3: 'Cy' }));
        localStorage.setItem(STORAGE_KEYS.parentStatus, JSON.stringify({ 1: true, 2: true, 3: false }));
        const { result, unmount } = renderHook(() => useProfile());
        unmount(); // The page reloads right after: nothing saves the erased profile again

        vi.spyOn(console, 'error').mockImplementation(() => {}); // jsdom cannot reload the page
        result.current.resetProfile();
        expect(localStorage.getItem(STORAGE_KEYS.profileSave(1))).toBeNull();
        expect(saveOf(2).skills.math.level).toBe(4);
        expect(saved(STORAGE_KEYS.profileNames)).toEqual({ 1: 'Player 1', 2: 'Bo', 3: 'Cy' });
        expect(saved(STORAGE_KEYS.parentStatus)).toEqual({ 1: false, 2: true, 3: false });
    });
});
