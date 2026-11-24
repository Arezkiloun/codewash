import { BASE_ASSETS } from '../data/gameData';
import { getSfxVolume } from '../infra/soundManager';

// Sound of a wrong answer, at the effects volume
export const playMismatch = () => {
    const audio = new Audio(BASE_ASSETS.audio.mismatch);
    audio.volume = getSfxVolume();
    audio.play().catch(() => {});
};
