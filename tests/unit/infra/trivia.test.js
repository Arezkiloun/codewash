import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeEntities, loadTriviaQuestions, toQuestion, triviaDifficulty } from '@/infra/trivia';
import { OFFLINE_TRIVIA } from '@/data/triviaQuestions';

// Fake fetch: answers with this body, or fails like the network
const respond = (body, { ok = true, status = 200 } = {}) => vi.fn(async () => ({ ok, status, json: async () => body }));

const apiQuestion = {
    type: 'multiple',
    difficulty: 'easy',
    category: 'Animals',
    question: 'Which animal says &quot;moo&quot;?',
    correct_answer: 'Cow',
    incorrect_answers: ['Sheep', 'Pig', 'Horse'],
};

describe('trivia client', () => {
    beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('maps the game difficulty to easy, medium and hard', () => {
        expect([1, 2, 3, 5, 6, 7].map(triviaDifficulty)).toEqual(['easy', 'easy', 'medium', 'medium', 'hard', 'hard']);
    });

    it('decodes HTML entities as text, without running markup', () => {
        expect(decodeEntities('&quot;Caf&eacute;&quot; &amp; &#039;tea&#039;')).toBe('"Café" & \'tea\'');
        expect(decodeEntities('<img src=x onerror=alert(1)>ok')).toBe('ok');
    });

    it('keeps the right answer among the four, decoded', () => {
        const question = toQuestion(apiQuestion);
        expect(question.question).toBe('Which animal says "moo"?');
        expect(question.correct).toBe('Cow');
        expect([...question.answers].sort()).toEqual(['Cow', 'Horse', 'Pig', 'Sheep']);
    });

    it('asks Open Trivia DB for ten multiple choice questions of the difficulty', async () => {
        const fetchImpl = respond({ response_code: 0, results: [apiQuestion] });
        const result = await loadTriviaQuestions({ difficulty: 4, fetchImpl });
        expect(fetchImpl.mock.calls[0][0]).toBe(
            'https://opentdb.com/api.php?amount=10&type=multiple&difficulty=medium',
        );
        expect(result).toMatchObject({ source: 'api', questions: [{ correct: 'Cow' }] });
    });

    it.each([
        ['an API error code (rate limit)', respond({ response_code: 5, results: [] }), 'Open Trivia DB code 5'],
        ['no results', respond({ response_code: 0, results: [] }), 'Open Trivia DB code 0'],
        ['an HTTP error', respond({}, { ok: false, status: 503 }), 'HTTP 503'],
        ['a network error', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))), 'Failed to fetch'],
    ])('plays offline on %s', async (_, fetchImpl, error) => {
        const result = await loadTriviaQuestions({ difficulty: 1, fetchImpl });
        expect(result).toMatchObject({ source: 'offline', error });
        expect(result.questions.length).toBe(OFFLINE_TRIVIA.filter((q) => q.difficulty === 'easy').length);
        expect(result.questions.every((q) => q.answers.includes(q.correct))).toBe(true);
    });

    it('stops waiting after the timeout and plays offline', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const fetchImpl = vi.fn(
            (url, { signal }) =>
                new Promise((resolve, reject) => {
                    signal.addEventListener('abort', () =>
                        reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
                    );
                }),
        );
        const pending = loadTriviaQuestions({ difficulty: 7, fetchImpl, timeout: 1000 });
        vi.advanceTimersByTime(1000);
        const result = await pending;
        expect(result).toMatchObject({ source: 'offline', error: 'timeout' });
        expect(result.questions.every((q) => q.difficulty === 'hard')).toBe(true);
    });
});
