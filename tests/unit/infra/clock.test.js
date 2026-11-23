import { afterEach, describe, expect, it, vi } from 'vitest';
import { clock, createClock } from '@/infra/clock';

describe('clock', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('returns the injected time', () => {
        const fixed = createClock(() => 1000);
        expect(fixed.now()).toBe(1000);
    });

    it('formats the current UTC day', () => {
        const fixed = createClock(() => new Date('2026-03-01T23:30:00Z').getTime());
        expect(fixed.today()).toBe('2026-03-01');
    });

    it('reads the system time by default', () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        expect(clock.now()).toBe(new Date('2026-01-15T10:00:00Z').getTime());
        expect(clock.today()).toBe('2026-01-15');
    });
});
