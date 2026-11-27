import PatternsGame from './PatternsGame';

export const patternsGame = {
    id: 'patterns',
    Game: PatternsGame,
    createChallenge: () => ({ type: 'patterns', question: 'Simon Says!', answer: 'WIN' }),
};
