import { afterEach, describe, expect, it, vi } from 'vitest';
import process from 'node:process';
import { clock, createClock } from '@/infra/clock';

describe('clock', () => {
    const systemTimeZone = process.env.TZ;

    afterEach(() => {
        vi.useRealTimers();
        process.env.TZ = systemTimeZone;
    });

    it('returns the injected time', () => {
        const fixed = createClock(() => 1000);
        expect(fixed.now()).toBe(1000);
    });

    // C-16: the day of the player, not the UTC day
    it('formats the current local day', () => {
        const fixed = createClock(() => new Date('2026-03-01T23:30:00Z').getTime());
        process.env.TZ = 'Europe/Paris';
        expect(fixed.today()).toBe('2026-03-02');
        process.env.TZ = 'America/New_York';
        expect(fixed.today()).toBe('2026-03-01');
    });

    it('pads the month and the day', () => {
        process.env.TZ = 'UTC';
        expect(createClock(() => new Date('2026-01-05T10:00:00Z').getTime()).today()).toBe('2026-01-05');
    });

    it('reads the system time by default', () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
        expect(clock.now()).toBe(new Date('2026-01-15T10:00:00Z').getTime());
        expect(clock.today()).toBe('2026-01-15');
    });
});
