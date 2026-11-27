import MathGame from './MathGame';
import { generateMathProblem } from '../../domain/gameUtils';

export const mathGame = {
    id: 'math',
    Game: MathGame,
    createChallenge: (difficulty) => generateMathProblem(difficulty),
};
