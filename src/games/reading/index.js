import ReadingGame from './ReadingGame';
import { getReadingWord } from '../../domain/gameUtils';

export const readingGame = {
    id: 'reading',
    Game: ReadingGame,
    createChallenge: (difficulty) => {
        const word = getReadingWord(difficulty);
        return { type: 'reading', question: word, answer: word };
    },
};
