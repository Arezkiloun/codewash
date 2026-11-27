// Single access point to the current time, so tests can freeze it.

const pad = (number) => String(number).padStart(2, '0');

export const createClock = (nowFn = () => Date.now()) => ({
    now: () => nowFn(),
    // Calendar day where the player is (local time zone), YYYY-MM-DD
    today: () => {
        const date = new Date(nowFn());
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    },
});

export const clock = createClock();
