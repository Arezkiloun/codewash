// Single access point to randomness, so tests can fix it without replacing Math.random.

export const createRandom = (source = () => Math.random()) => {
    let next = source;
    const float = () => next();
    return {
        // Number in [0, 1)
        float,
        // Integer between min and max, both included
        int: (min, max) => Math.floor(float() * (max - min + 1)) + min,
        // One item of a non-empty array
        pick: (items) => items[Math.floor(float() * items.length)],
        // Replaces the source, for tests. Without argument, goes back to the original one.
        use: (newSource = source) => {
            next = newSource;
        },
    };
};

export const random = createRandom();
