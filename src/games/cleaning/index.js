import CleaningGame from './CleaningGame';

export const cleaningGame = {
    id: 'cleaning',
    Game: CleaningGame,
    createChallenge: () => ({ type: 'manual', question: 'Task Complete?', answer: 'yes' }),
    // No battle info panel, and the difficulty does not change a chore
    battleInfo: false,
    fixedDifficulty: true,
};
