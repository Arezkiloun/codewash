// Tempo of the patterns game: how long each axolotl stays lit, and the pause between two

const MAX_TEMPO_DELAY = 800; // Slowest tempo (difficulty 1, round 1)
const MIN_TEMPO_DELAY = 200; // Fastest tempo (difficulty 7, always)

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const lerp = (start, end, t) => start + (end - start) * clamp(t, 0, 1);

/**
 * Difficulty sets the starting delay (800 ms at 1, 200 ms at 7) and how many rounds it takes
 * to reach the fastest tempo (about 10 at difficulty 1, 1 at difficulty 7).
 * @returns {{ onDelay: number, offDelay: number }} Lit time, then pause (35% of it, 100 ms at least)
 */
export const getTempoDelays = (completedRounds, difficulty) => {
    const round = completedRounds + 1;
    const startingDelay = lerp(MAX_TEMPO_DELAY, MIN_TEMPO_DELAY, (difficulty - 1) / 6);
    const maxRunwayRounds = lerp(10, 1, (difficulty - 1) / 6);
    const runwayProgress = maxRunwayRounds > 1 ? (round - 1) / (maxRunwayRounds - 1) : 1;
    const onDelay = clamp(lerp(startingDelay, MIN_TEMPO_DELAY, runwayProgress), MIN_TEMPO_DELAY, MAX_TEMPO_DELAY);
    const offDelay = Math.max(100, Math.round(onDelay * 0.35));
    return { onDelay, offDelay };
};
