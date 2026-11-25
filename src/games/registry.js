import { cleaningGame } from './cleaning';
import { mathGame } from './math';
import { memoryGame } from './memory';
import { patternsGame } from './patterns';
import { readingGame } from './reading';
import { triviaGame } from './trivia';
import { writingGame } from './writing';

/**
 * Every mini-game, by challenge type. A game gives:
 * - `Game`: its battle screen, with `challenge`, `difficulty`, `themeData`, the voice props and `onAnswer`
 * - `createChallenge(difficulty)`: the challenge of a battle round
 * - optional card options: `fullCard` (the game takes the whole card), `battleInfo: false`
 *   (no side panel), `fixedDifficulty` (no difficulty buttons)
 */
export const GAMES = Object.fromEntries(
    [readingGame, mathGame, writingGame, cleaningGame, memoryGame, patternsGame, triviaGame].map((game) => [
        game.id,
        game,
    ]),
);

export const getGame = (challengeType) => GAMES[challengeType] || null;
