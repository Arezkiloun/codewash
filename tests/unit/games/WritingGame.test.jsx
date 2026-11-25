import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import WritingGame from '@/games/writing/WritingGame';

vi.mock('@/games/sounds', () => ({ playMismatch: vi.fn() }));

const challenge = (answer) => ({ type: 'writing', question: 'Spell it!', answer, images: ['item.png'] });
const type = (value) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });

describe('WritingGame', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
    afterEach(() => {
        vi.useRealTimers();
        vi.clearAllMocks();
    });

    it('shows the item and one box per letter, a gap per space', () => {
        const { container } = render(<WritingGame challenge={challenge('ICE CREAM')} onAnswer={vi.fn()} />);
        expect(container.querySelector('img')).toBeTruthy();
        expect(container.querySelectorAll('.border-b-4')).toHaveLength(8);
    });

    it('sends the word in capitals, spaces left out', () => {
        const onAnswer = vi.fn();
        render(<WritingGame challenge={challenge('ICE CREAM')} onAnswer={onAnswer} />);
        type('ice cream');
        expect(onAnswer).toHaveBeenCalledWith('ICECREAM');
    });

    // Fixed by C-12: a wrong spelling used to cost nothing, a wrong math answer cost a heart
    it('sends a wrong answer at full length, then clears the input', () => {
        const onAnswer = vi.fn();
        render(<WritingGame challenge={challenge('CAT')} onAnswer={onAnswer} />);
        type('COT');
        expect(onAnswer).toHaveBeenCalledWith('WRONG');
        act(() => vi.advanceTimersByTime(510));
        expect(screen.getByRole('textbox').value).toBe('');
    });

    it('uses smaller boxes for long words', () => {
        const { container } = render(<WritingGame challenge={challenge('WATERMELON')} onAnswer={vi.fn()} />);
        expect(container.querySelector('.w-7')).toBeTruthy();
    });
});
