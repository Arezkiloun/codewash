import WritingGame from './WritingGame';
import { getWordForDifficulty } from '../../domain/gameUtils';

export const writingGame = {
    id: 'writing',
    Game: WritingGame,
    createChallenge: (difficulty) => {
        const item = getWordForDifficulty(difficulty);
        // The answer is the display name in capitals, spaces included for multi-word items
        return {
            type: 'writing',
            question: 'Spell it!',
            answer: item.displayName.toUpperCase(),
            images: [item.image],
            displayName: item.displayName,
        };
    },
};
