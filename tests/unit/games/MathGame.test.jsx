import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import MathGame from '@/games/math/MathGame';

vi.mock('@/games/playMismatch', () => ({ playMismatch: vi.fn() }));

const challenge = (answer) => ({ type: 'math', question: `? = ${answer}`, answer });
const type = (value) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });

describe('MathGame', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
    afterEach(() => {
        vi.useRealTimers();
        vi.clearAllMocks();
    });

    it('shows the problem and one box per digit of the answer', () => {
        const { container } = render(<MathGame challenge={challenge(12)} onAnswer={vi.fn()} />);
        expect(screen.getByText('? = 12')).toBeTruthy();
        expect(container.querySelectorAll('.border-b-4')).toHaveLength(2);
    });

    it('sends the right result as soon as it is typed', () => {
        const onAnswer = vi.fn();
        render(<MathGame challenge={challenge(12)} onAnswer={onAnswer} />);
        type('1');
        expect(onAnswer).not.toHaveBeenCalled();
        type('12');
        expect(onAnswer).toHaveBeenCalledWith('12');
        expect(screen.getByRole('textbox').value).toBe('');
    });

    it('keeps digits only', () => {
        render(<MathGame challenge={challenge(123)} onAnswer={vi.fn()} />);
        type('1a2');
        expect(screen.getByRole('textbox').value).toBe('12');
    });

    it('sends a wrong answer at full length, then clears the input', () => {
        const onAnswer = vi.fn();
        render(<MathGame challenge={challenge(12)} onAnswer={onAnswer} />);
        type('13');
        expect(onAnswer).toHaveBeenCalledWith('WRONG');
        expect(screen.getByRole('textbox').disabled).toBe(true);
        act(() => vi.advanceTimersByTime(510));
        expect(screen.getByRole('textbox')).toMatchObject({ value: '', disabled: false });
    });

    it('starts a new challenge with an empty input', () => {
        const { rerender } = render(<MathGame challenge={challenge(12)} onAnswer={vi.fn()} />);
        type('1');
        rerender(<MathGame challenge={challenge(34)} onAnswer={vi.fn()} />);
        expect(screen.getByRole('textbox').value).toBe('');
    });
});
