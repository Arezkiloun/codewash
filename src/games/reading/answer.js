import { HOMOPHONES } from '../../data/gameData';

// Shorter transcripts are noise, not an attempt at the word
const MIN_SPOKEN_TEXT_LENGTH = 2;

// The word read right: the answer itself or one of its homophones
export const isReadingAnswer = (spoken, answer) => spoken === answer || Boolean(HOMOPHONES[answer]?.includes(spoken));

// Another word, long enough to be an attempt
export const isReadingMiss = (spoken, answer) =>
    !isReadingAnswer(spoken, answer) && spoken.length >= MIN_SPOKEN_TEXT_LENGTH;
