import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import PhantomEvent from '@/games/PhantomEvent';

// Renders the whole game: a loaded machine needs more than the default 5 s
vi.setConfig({ testTimeout: 15_000 });

// Golden master of the phantom spawn schedule and its cooldown in localStorage.

const NOW = new Date('2026-01-15T10:00:00Z').getTime();
const MINUTE = 60 * 1000;
const KEY = 'phantomEvent_lastSpawn_v1';

const mount = () => render(<PhantomEvent battlingSkillId={null} onAwardLevel={vi.fn()} onPhantomCaught={vi.fn()} />);

describe('PhantomEvent schedule', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        vi.setSystemTime(NOW);
        vi.spyOn(Math, 'random').mockReturnValue(0);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('spawns right away when no phantom was ever seen', () => {
        mount();
        act(() => vi.advanceTimersByTime(0));
        expect(localStorage.getItem(KEY)).toBe(String(NOW));
    });

    it('waits for the end of the 5 minute cooldown', () => {
        localStorage.setItem(KEY, String(NOW - MINUTE));
        mount();
        act(() => vi.advanceTimersByTime(4 * MINUTE - 1));
        expect(localStorage.getItem(KEY)).toBe(String(NOW - MINUTE));
        act(() => vi.advanceTimersByTime(1));
        expect(localStorage.getItem(KEY)).toBe(String(NOW + 4 * MINUTE));
    });

    it('counts the next cooldown from the previous spawn, flight included', () => {
        mount();
        act(() => vi.advanceTimersByTime(0));
        act(() => vi.advanceTimersByTime(8000));
        expect(localStorage.getItem(KEY)).toBe(String(NOW));
        act(() => vi.advanceTimersByTime(5 * MINUTE - 8000 - 1));
        expect(localStorage.getItem(KEY)).toBe(String(NOW));
        act(() => vi.advanceTimersByTime(1));
        expect(localStorage.getItem(KEY)).toBe(String(NOW + 5 * MINUTE));
    });
});
