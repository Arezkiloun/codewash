import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { MIC_OFF_TEXT, RESTART_DELAY, useVoice } from '@/app/useVoice';

let instances;

class FakeSpeechRecognition {
    constructor() {
        instances.push(this);
        this.stop = vi.fn();
    }
    start() {
        this.onstart?.();
    }
}

const last = () => instances[instances.length - 1];
const say = (transcript) => act(() => last().onresult({ results: [[{ transcript }]] }));

const setup = ({ challenge = { type: 'reading', answer: 'CAT' }, battle = 'reading' } = {}) => {
    const state = { challenge, battle };
    const onAnswer = vi.fn();
    const hook = renderHook(() =>
        useVoice({ getChallenge: () => state.challenge, getBattle: () => state.battle, onAnswer }),
    );
    return { ...hook, state, onAnswer };
};

describe('useVoice', () => {
    beforeEach(() => {
        instances = [];
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.spyOn(console, 'error').mockImplementation(() => {});
        window.webkitSpeechRecognition = FakeSpeechRecognition;
    });

    afterEach(() => {
        delete window.webkitSpeechRecognition;
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('listens in English, continuously, once started', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        expect(last()).toMatchObject({ lang: 'en-US', continuous: true });
        expect(result.current).toMatchObject({ isListening: true, spokenText: 'Listening...' });
    });

    it('does not start a second recognition while one is active', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        act(() => result.current.startListening('reading'));
        expect(instances).toHaveLength(1);
    });

    it('does nothing without the Web Speech API', () => {
        delete window.webkitSpeechRecognition;
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        expect(result.current.isListening).toBe(false);
    });

    it('survives a recognition that fails to start', () => {
        window.webkitSpeechRecognition = class {
            start() {
                throw new Error('busy');
            }
        };
        const { result } = setup();
        expect(() => act(() => result.current.startListening('reading'))).not.toThrow();
        expect(result.current.isListening).toBe(false);
    });

    it('sends a right answer for the word, its homophones and messy transcripts', () => {
        const { result, onAnswer } = setup({ challenge: { type: 'reading', answer: 'TO' } });
        act(() => result.current.startListening('reading'));
        say('to.');
        say('too');
        expect(onAnswer.mock.calls).toEqual([['reading'], ['reading']]);
        expect(result.current.spokenText).toBe('TOO');
    });

    it('sends a wrong answer for another word, and ignores one letter', () => {
        const { result, onAnswer } = setup();
        act(() => result.current.startListening('reading'));
        say('a');
        say('dog');
        expect(onAnswer.mock.calls).toEqual([['reading', 'WRONG']]);
    });

    it('ignores words when the challenge is not a reading one', () => {
        const { result, onAnswer, state } = setup({ challenge: { type: 'math', answer: '4' } });
        act(() => result.current.startListening('reading'));
        say('cat');
        state.challenge = null;
        say('cat');
        expect(onAnswer).not.toHaveBeenCalled();
    });

    // C-25: the end callback used to read the battle of the render where listening started, which had none
    it('listens again when the recognition stops by itself during the battle', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        const first = last();
        act(() => first.onend());
        expect(result.current.isListening).toBe(false);
        act(() => vi.advanceTimersByTime(RESTART_DELAY));
        expect(last()).not.toBe(first);
        expect(result.current.isListening).toBe(true);
    });

    it('stays off when the recognition stops after the battle ended', () => {
        const { result, state } = setup();
        act(() => result.current.startListening('reading'));
        state.battle = null;
        act(() => last().onend());
        act(() => vi.advanceTimersByTime(RESTART_DELAY));
        expect(instances).toHaveLength(1);
        expect(result.current.spokenText).toBe(MIC_OFF_TEXT);
    });

    it('stays off when the battle ends during the restart delay', () => {
        const { result, state } = setup();
        act(() => result.current.startListening('reading'));
        act(() => last().onend());
        state.battle = null;
        act(() => vi.advanceTimersByTime(RESTART_DELAY));
        expect(instances).toHaveLength(1);
    });

    it('stays off when the player stopped the mic', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        const first = last();
        act(() => result.current.stopListening());
        expect(first.stop).toHaveBeenCalled();
        act(() => first.onend());
        act(() => vi.advanceTimersByTime(RESTART_DELAY));
        expect(instances).toHaveLength(1);
        expect(result.current).toMatchObject({ isListening: false, spokenText: MIC_OFF_TEXT });
    });

    it('still turns the mic off when the recognition fails to stop', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        last().stop.mockImplementation(() => {
            throw new Error('already stopped');
        });
        act(() => result.current.stopListening());
        expect(result.current).toMatchObject({ isListening: false, spokenText: MIC_OFF_TEXT });
    });

    it('toggles the mic off then on with the button', () => {
        const { result } = setup();
        act(() => result.current.toggleListening('reading'));
        expect(result.current.isListening).toBe(true);
        act(() => result.current.toggleListening('reading'));
        expect(result.current.isListening).toBe(false);
        act(() => result.current.toggleListening('reading'));
        expect(instances).toHaveLength(2);
        expect(result.current.isListening).toBe(true);
    });

    it('starts again with the button after the recognition stopped by itself outside a battle', () => {
        const { result, state } = setup({ battle: null });
        act(() => result.current.toggleListening('reading'));
        act(() => last().onend());
        state.battle = 'reading';
        act(() => result.current.toggleListening('reading'));
        expect(instances).toHaveLength(2);
    });

    it('says when the mic is not available', () => {
        delete window.webkitSpeechRecognition;
        const { result } = setup();
        act(() => result.current.toggleListening('reading'));
        expect(result.current.spokenText).toBe('Mic not available');
    });

    it('stays off when the mic is refused during the battle', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        act(() => {
            last().onerror({ error: 'not-allowed' });
            last().onend();
        });
        act(() => vi.advanceTimersByTime(RESTART_DELAY * 3));
        expect(instances).toHaveLength(1);
        expect(result.current).toMatchObject({ isListening: false, spokenText: 'Mic permission denied' });
    });

    it('stays off when no microphone is found', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        act(() => {
            last().onerror({ error: 'audio-capture' });
            last().onend();
        });
        act(() => vi.advanceTimersByTime(RESTART_DELAY));
        expect(instances).toHaveLength(1);
        expect(result.current.spokenText).toBe('Mic not available');
    });

    it('keeps a new recognition listening when the old one ends late', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        const old = last();
        act(() => result.current.stopListening());
        act(() => result.current.startListening('reading'));
        act(() => old.onend());
        expect(result.current.isListening).toBe(true);
    });

    it('says when the mic permission is denied, and ignores other errors', () => {
        const { result } = setup();
        act(() => result.current.startListening('reading'));
        act(() => last().onerror({ error: 'no-speech' }));
        expect(result.current.isListening).toBe(true);
        act(() => last().onerror({ error: 'not-allowed' }));
        expect(result.current).toMatchObject({ isListening: false, spokenText: 'Mic permission denied' });
    });
});
