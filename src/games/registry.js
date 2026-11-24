import { mathGame } from './math';
import { readingGame } from './reading';

// Games with their own folder, by challenge type: the screen of the battle and how to build a challenge.
// The other games are still drawn by SkillCard.
export const GAMES = {
    [mathGame.id]: mathGame,
    [readingGame.id]: readingGame,
};

export const getGame = (challengeType) => GAMES[challengeType] || null;
