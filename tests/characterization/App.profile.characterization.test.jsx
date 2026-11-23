import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '@/app/App';

// Renders the whole game: a loaded machine needs more than the default 5 s
vi.setConfig({ testTimeout: 15_000 });

// Golden master of theme changes and profile switching.

// The settings button has no accessible name, only a lucide icon
const openSettings = () => act(() => fireEvent.click(document.querySelector('svg.lucide-settings').closest('button')));

const saved = (id) => JSON.parse(localStorage.getItem(`heroSkills_v23_p${id}`));

describe('App profiles and themes', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
        window.HTMLMediaElement.prototype.pause = vi.fn();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('saves the theme and counts the change once', () => {
        render(<App />);
        act(() => fireEvent.click(screen.getByRole('button', { name: /K-Pop Demon Hunters/ })));
        expect(saved(1).theme).toBe('kpop');
        expect(saved(1).stats.themeChanges).toBe(1);
    });

    it('unlocks the first theme change achievement', () => {
        render(<App />);
        act(() => fireEvent.click(screen.getByRole('button', { name: /Pokemon/ })));
        act(() => vi.advanceTimersByTime(100));
        expect(document.body.textContent).toMatch(/achievement unlocked/i);
    });

    it('switches profile and loads its skills and theme', () => {
        localStorage.setItem(
            'heroSkills_v23_p2',
            JSON.stringify({ skills: { math: { level: 9 } }, theme: 'spy', stats: { totalDeaths: 0 } }),
        );
        render(<App />);
        openSettings();
        act(() => fireEvent.click(screen.getByText(/Player 2/)));
        expect(localStorage.getItem('currentProfile_v1')).toBe('2');
        expect(saved(2).skills.math.level).toBe(9);
        expect(saved(2).theme).toBe('spy');
    });

    it('keeps the stats and cosmetics of each profile apart', () => {
        // Fixed: switching profile used to write the stats and border of the previous profile into the new one
        localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills: {}, stats: { totalDeaths: 4 } }));
        localStorage.setItem('heroSkills_v23_p2', JSON.stringify({ skills: {}, stats: { totalDeaths: 0 } }));
        localStorage.setItem('borderEffect_p1', 'rainbow');
        render(<App />);
        openSettings();
        act(() => fireEvent.click(screen.getByText(/Player 2/)));
        expect(saved(2).stats.totalDeaths).toBe(0);
        expect(saved(1).stats.totalDeaths).toBe(4);
        expect(localStorage.getItem('borderEffect_p2')).toBe('solid');
        expect(localStorage.getItem('borderEffect_p1')).toBe('rainbow');
    });
});
