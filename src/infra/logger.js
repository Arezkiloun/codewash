const MAX_ENTRIES = 500;
const entries = [];

function record(level, message, context) {
    entries.push({ time: new Date().toISOString(), level, message, context });
    if (entries.length > MAX_ENTRIES) entries.shift();
}

export const logger = {
    info(message, context) {
        record('info', message, context);
    },
    warn(message, context) {
        record('warn', message, context);
        console.warn(message, context ?? '');
    },
    error(message, context) {
        record('error', message, context);
        console.error(message, context ?? '');
    },
    getEntries() {
        return [...entries];
    },
};

export function installGlobalHandlers() {
    window.onerror = (message, source, line, column, error) => {
        logger.error(String(message), { source, line, column, stack: error?.stack });
    };
    window.addEventListener('unhandledrejection', (event) => {
        logger.error('Unhandled promise rejection', { reason: String(event.reason) });
    });
}
