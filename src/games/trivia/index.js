import TriviaGame from './TriviaGame';

export const triviaGame = {
    id: 'trivia',
    Game: TriviaGame,
    // The questions are loaded by the game screen: the challenge only starts the round
    createChallenge: () => ({ type: 'trivia', question: 'Trivia!', answer: 'WIN' }),
};
