import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '@/app/App';
import { setLanguage } from '@/i18n';

// Renders the whole game: a loaded machine needs more than the default 5 s
vi.setConfig({ testTimeout: 15_000 });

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

describe('App language', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        vi.spyOn(Math, 'random').mockReturnValue(0);
        vi.spyOn(console, 'log').mockImplementation(() => {});
        window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
        window.HTMLMediaElement.prototype.pause = vi.fn();
        window.webkitSpeechRecognition = FakeSpeechRecognition;
    });

    afterEach(() => {
        act(() => setLanguage('en'));
        delete window.webkitSpeechRecognition;
        recognition = undefined;
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    // C-17: every icon button has a name a screen reader can say, in the chosen language
    it('names every icon button of the main screen', () => {
        render(<App />);
        const names = [
            'Settings',
            'Cosmetics',
            'Achievements and progress',
            'Report a bug',
            'Previous skill',
            'Next skill',
        ];
        names.forEach((name) => expect(screen.getByRole('button', { name })).toBeTruthy());
        act(() => setLanguage('fr'));
        expect(screen.getByRole('button', { name: 'Paramètres' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Signaler un bug' })).toBeTruthy();
    });

    it('plays in French from the language menu: texts, reading words and speech recognition', () => {
        render(<App />);
        act(() => fireEvent.click(screen.getByRole('button', { name: 'Language' })));
        act(() => fireEvent.click(screen.getByRole('button', { name: 'Français' })));
        expect(screen.getByRole('button', { name: 'Langue' })).toBeTruthy();
        act(() => fireEvent.click(screen.getByRole('button', { name: /enchanter/i })));
        expect(recognition.lang).toBe('fr-FR');
        expect(screen.getByText('SAC')).toBeTruthy();
        expect(screen.getByText('J’écoute...')).toBeTruthy();
    });
});
