import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import TriviaGame from '@/games/trivia/TriviaGame';
import { loadTriviaQuestions } from '@/infra/trivia';

vi.mock('@/games/sounds', () => ({ playMismatch: vi.fn() }));
vi.mock('@/infra/trivia', () => ({ loadTriviaQuestions: vi.fn() }));

const question = (n) => ({
    question: `Question ${n}?`,
    correct: `Right ${n}`,
    answers: [`Right ${n}`, 'Wrong A', 'Wrong B', 'Wrong C'],
});

// Renders the game once its first batch of questions is loaded
const setup = async (batches, source = 'api') => {
    batches.forEach((questions) => loadTriviaQuestions.mockResolvedValueOnce({ questions, source }));
    const onAnswer = vi.fn();
    render(<TriviaGame difficulty={1} onAnswer={onAnswer} />);
    await act(async () => {});
    return onAnswer;
};

const choose = (name) => fireEvent.click(screen.getByRole('button', { name }));
const nextQuestion = () =>
    act(async () => {
        vi.advanceTimersByTime(700);
    });

describe('TriviaGame', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
    afterEach(() => {
        vi.useRealTimers();
        vi.clearAllMocks();
    });

    it('shows a loading message until the questions arrive', () => {
        loadTriviaQuestions.mockReturnValueOnce(new Promise(() => {}));
        render(<TriviaGame difficulty={1} onAnswer={vi.fn()} />);
        expect(screen.getByText('Loading questions...')).toBeTruthy();
    });

    it('hits on the right answer, then shows the next question', async () => {
        const onAnswer = await setup([[question(1), question(2)]]);
        expect(screen.getByText('Question 1?')).toBeTruthy();
        choose('Right 1');
        expect(onAnswer).toHaveBeenCalledWith('WIN');
        choose('Wrong A');
        expect(onAnswer).toHaveBeenCalledTimes(1);
        await nextQuestion();
        expect(screen.getByText('Question 2?')).toBeTruthy();
    });

    it('costs a heart on a wrong answer and shows the right one', async () => {
        const onAnswer = await setup([[question(1), question(2)]]);
        choose('Wrong B');
        expect(onAnswer).toHaveBeenCalledWith('WRONG');
        expect(screen.getByRole('button', { name: 'Right 1' }).className).toContain('border-green-500');
        expect(screen.getByRole('button', { name: 'Wrong B' }).className).toContain('border-red-500');
    });

    it('loads a new batch after the last question', async () => {
        await setup([[question(1)], [question(2)]]);
        choose('Right 1');
        await nextQuestion();
        await act(async () => {});
        expect(loadTriviaQuestions).toHaveBeenCalledTimes(2);
        expect(screen.getByText('Question 2?')).toBeTruthy();
    });

    it('says when the questions come from the offline bank', async () => {
        await setup([[question(1)]], 'offline');
        expect(screen.getByText('Offline questions')).toBeTruthy();
    });
});
