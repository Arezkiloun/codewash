import { FRIENDLY_MOBS } from '../../data/gameData';
import { random } from '../../infra/random';

// Pairs of friendly mobs, shuffled: the first `pairs` mobs of a shuffled list, each twice
export const createDeck = (pairs) => {
    const mobs = Object.keys(FRIENDLY_MOBS)
        .sort(() => random.float() - 0.5)
        .slice(0, pairs);
    return [...mobs, ...mobs]
        .sort(() => random.float() - 0.5)
        .map((mob, i) => ({ id: i, color: mob, img: FRIENDLY_MOBS[mob] }));
};
