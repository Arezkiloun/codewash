import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import PatternsGame from '@/games/patterns/PatternsGame';
import { getTempoDelays } from '@/games/patterns/tempo';
import { random } from '@/infra/random';
import { playMatch, playMismatch } from '@/games/sounds';

vi.mock('@/games/sounds', () => ({ playAxolotlNote: vi.fn(), playMatch: vi.fn(), playMismatch: vi.fn() }));

describe('getTempoDelays', () => {
    it('starts slow at difficulty 1 and speeds up over about 10 rounds', () => {
        expect(getTempoDelays(0, 1)).toEqual({ onDelay: 800, offDelay: 280 });
        expect(getTempoDelays(9, 1)).toEqual({ onDelay: 200, offDelay: 100 });
    });

    it('is at full speed from the first round at difficulty 7', () => {
        expect(getTempoDelays(0, 7)).toEqual({ onDelay: 200, offDelay: 100 });
    });
});

describe('PatternsGame', () => {
    // Long enough for a whole sequence of a few axolotls to play
    const watch = () => act(() => vi.advanceTimersByTime(10_000));
    const click = (color) => act(() => fireEvent.click(screen.getByAltText(color).parentElement));

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        random.use(() => 0);
    });

    afterEach(() => {
        random.use();
        vi.useRealTimers();
        vi.clearAllMocks();
    });

    it('plays the sequence, then gives the turn to the player', () => {
        render(<PatternsGame difficulty={1} onAnswer={vi.fn()} />);
        expect(screen.getByText('Watch!')).toBeTruthy();
        watch();
        expect(screen.getByText('Your turn!')).toBeTruthy();
    });

    it('deals more damage at each round won', () => {
        const onAnswer = vi.fn();
        render(<PatternsGame difficulty={1} onAnswer={onAnswer} />);
        watch();
        click('Pink');
        watch();
        expect(playMatch).toHaveBeenCalled();
        expect(onAnswer).toHaveBeenLastCalledWith('WIN', 2);
        click('Pink');
        click('Pink');
        watch();
        expect(onAnswer).toHaveBeenLastCalledWith('WIN', 3);
        expect(screen.getByText(/Round: 2/)).toBeTruthy();
    });

    it('ends the game on a wrong axolotl, and Retry starts again', () => {
        render(<PatternsGame difficulty={1} onAnswer={vi.fn()} />);
        watch();
        click('Pink');
        watch();
        click('Cyan');
        expect(playMismatch).toHaveBeenCalled();
        expect(screen.getByText('Game Over! Rounds: 1')).toBeTruthy();
        click('Pink');
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(screen.getByText(/Round: 0/)).toBeTruthy();
        watch();
        expect(screen.getByText('Your turn!')).toBeTruthy();
    });

    it('draws a whole new sequence each round at the top difficulty', () => {
        render(<PatternsGame difficulty={7} onAnswer={vi.fn()} />);
        watch();
        click('Pink');
        watch();
        click('Pink');
        click('Pink');
        watch();
        expect(screen.getByText(/Round: 2/)).toBeTruthy();
    });
});
