// Questions of the trivia game: Open Trivia DB (https://opentdb.com), or the offline bank when it cannot answer.
import { OFFLINE_TRIVIA } from '../data/triviaQuestions';
import { random } from './random';
import { logger } from './logger';

const API_URL = 'https://opentdb.com/api.php';
export const QUESTIONS_PER_LOAD = 10;
// Past this delay the game stops waiting and plays offline (ms)
export const TRIVIA_TIMEOUT = 5000;

// Game difficulty 1 to 7 → difficulty of the questions
export const triviaDifficulty = (difficulty) => (difficulty <= 2 ? 'easy' : difficulty <= 5 ? 'medium' : 'hard');

// Open Trivia DB sends HTML entities (&quot;, &#039;, &eacute;...): parsed as text, never run
export const decodeEntities = (text) => new DOMParser().parseFromString(text, 'text/html').documentElement.textContent;

const shuffle = (items) =>
    items
        .map((item) => ({ item, key: random.float() }))
        .sort((a, b) => a.key - b.key)
        .map(({ item }) => item);

// One question as the game uses it: the right answer among the others, in a random order
export const toQuestion = ({ question, correct_answer: correct, incorrect_answers: others, difficulty }) => ({
    question: decodeEntities(question),
    correct: decodeEntities(correct),
    answers: shuffle([correct, ...others].map(decodeEntities)),
    difficulty,
});

const offlineQuestions = (level) => {
    const sameLevel = OFFLINE_TRIVIA.filter((q) => q.difficulty === level);
    return shuffle(sameLevel.length > 0 ? sameLevel : OFFLINE_TRIVIA).map(toQuestion);
};

/**
 * Loads a batch of questions. Never throws: a timeout, a network error, an HTTP error or an API
 * error code (no results, rate limit...) gives the offline questions instead.
 * @returns {Promise<{ questions: object[], source: 'api' | 'offline', error?: string }>}
 */
// Questions of the API, or an error for anything but a successful, non-empty answer
const fetchApiQuestions = async (level, fetchImpl, signal) => {
    const url = `${API_URL}?amount=${QUESTIONS_PER_LOAD}&type=multiple&difficulty=${level}`;
    const response = await fetchImpl(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const hasQuestions = data.response_code === 0 && Array.isArray(data.results) && data.results.length > 0;
    if (!hasQuestions) throw new Error(`Open Trivia DB code ${data.response_code}`);
    return data.results.map(toQuestion);
};

export const loadTriviaQuestions = async ({ difficulty = 1, fetchImpl = fetch, timeout = TRIVIA_TIMEOUT } = {}) => {
    const level = triviaDifficulty(difficulty);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        return { questions: await fetchApiQuestions(level, fetchImpl, controller.signal), source: 'api' };
    } catch (error) {
        const reason = error.name === 'AbortError' ? 'timeout' : error.message;
        logger.warn('[Trivia] Playing offline:', reason);
        return { questions: offlineQuestions(level), source: 'offline', error: reason };
    } finally {
        clearTimeout(timer);
    }
};
