import MemoryGame from './MemoryGame';

export const memoryGame = {
    id: 'memory',
    Game: MemoryGame,
    createChallenge: () => ({ type: 'memory', question: 'Find Pairs!', answer: 'WIN' }),
    // The grid takes the whole card: no mob, no battle info panel, no difficulty change during the battle
    fullCard: true,
    battleInfo: false,
};
