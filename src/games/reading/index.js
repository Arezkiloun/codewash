import ReadingGame from './ReadingGame';
import { getReadingWord } from '../../domain/gameUtils';
import { getReadingWords } from '../../i18n';

export const readingGame = {
    id: 'reading',
    Game: ReadingGame,
    createChallenge: (difficulty) => {
        const word = getReadingWord(difficulty, getReadingWords());
        return { type: 'reading', question: word, answer: word };
    },
};
