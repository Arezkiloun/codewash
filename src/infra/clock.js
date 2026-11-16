// Single access point to the current time, so tests can freeze it.

export const createClock = (nowFn = () => Date.now()) => ({
    now: () => nowFn(),
    // Calendar day in UTC, YYYY-MM-DD
    today: () => new Date(nowFn()).toISOString().split('T')[0],
});

export const clock = createClock();
