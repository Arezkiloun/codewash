import { describe, it, expect } from 'vitest';
import { logger } from '@/infra/logger';

describe('logger', () => {
    it('records entries with their level', () => {
        logger.info('hello', { a: 1 });
        const last = logger.getEntries().at(-1);
        expect(last.level).toBe('info');
        expect(last.message).toBe('hello');
    });
});
