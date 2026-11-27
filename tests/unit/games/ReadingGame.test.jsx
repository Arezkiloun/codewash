import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ReadingGame from '@/games/reading/ReadingGame';

const challenge = { type: 'reading', question: 'CAT', answer: 'CAT' };

const setup = (props = {}) => {
    const all = {
        challenge,
        isBattling: true,
        isListening: true,
        spokenText: 'Listening...',
        onMicClick: vi.fn(),
        onAnswer: vi.fn(),
        ...props,
    };
    const view = render(<ReadingGame {...all} />);
    const hear = (spokenText, extra = {}) => view.rerender(<ReadingGame {...all} {...extra} spokenText={spokenText} />);
    return { ...view, ...all, hear };
};

const box = () => screen.getByText('CAT').parentElement;

describe('ReadingGame', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
    afterEach(() => vi.useRealTimers());

    it('shows the word and what the mic heard', () => {
        setup();
        expect(screen.getByText('CAT')).toBeTruthy();
        expect(screen.getByText('Listening...')).toBeTruthy();
    });

    it('turns red for a moment on a word read wrong', () => {
        const { hear } = setup();
        hear('DOG');
        expect(box().className).toContain('border-red-500');
        act(() => vi.advanceTimersByTime(500));
        expect(box().className).not.toContain('border-red-500');
    });

    it('stays calm on the right word, a voice status, or outside a battle', () => {
        const { hear } = setup();
        hear('CAT');
        hear('Mic Off');
        hear('DOG', { isBattling: false });
        expect(box().className).not.toContain('border-red-500');
    });

    it('says the mic is off when it is not listening', () => {
        setup({ isListening: false, spokenText: '' });
        expect(screen.getByText('Mic Off')).toBeTruthy();
        expect(screen.getByText('Tap to Speak')).toBeTruthy();
    });

    it('toggles the mic and lets the word be skipped', () => {
        const { onMicClick, onAnswer } = setup();
        fireEvent.click(screen.getAllByRole('button')[0]);
        expect(onMicClick).toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: /skip/i }));
        expect(onAnswer).toHaveBeenCalledWith('CAT');
    });
});
