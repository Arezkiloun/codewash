import { BASE_ASSETS } from '../data/gameData';
import { getSfxVolume, playClick } from '../infra/soundManager';

// Sounds of the mini-games, at the effects volume. The only place in src/games that plays audio.
const play = (path, onError = () => {}) => {
    const audio = new Audio(path);
    audio.volume = getSfxVolume();
    audio.play().catch(onError);
};

export const playMismatch = () => play(BASE_ASSETS.audio.mismatch);

export const playMatch = () => play(BASE_ASSETS.audio.match);

// Note of each axolotl of the patterns game
const AXOLOTL_NOTES = {
    Pink: 'c4',
    Cyan: 'd4',
    Gold: 'e4',
    Brown: 'f4',
    Blue: 'g4',
    Red: 'a4',
    Green: 'b4',
    Black: 'g5',
};

// Falls back to the click sound when the axolotl has no note or the file fails to load
export const playAxolotlNote = (color) => {
    const note = AXOLOTL_NOTES[color];
    if (!note) {
        playClick();
        return;
    }
    play(`assets/sounds/axolotl/${note}.wav`, () => playClick());
};
