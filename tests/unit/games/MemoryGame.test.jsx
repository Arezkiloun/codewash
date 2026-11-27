import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import MemoryGame from '@/games/memory/MemoryGame';
import { createDeck } from '@/games/memory/deck';
import { random } from '@/infra/random';
import { playMatch, playMismatch } from '@/games/sounds';

vi.mock('@/games/sounds', () => ({ playMatch: vi.fn(), playMismatch: vi.fn() }));
vi.mock('@/infra/soundManager', () => ({ playClick: vi.fn() }));

const themeData = { assets: { cardBack: 'back.png' } };
// Every slot of the grid, in deck order: a found pair leaves an empty slot
const cards = () => Array.from(document.querySelector('.grid').children);

// Indexes of the two cards of each mob, in deck order
const pairsOf = (deck) => {
    const byMob = {};
    deck.forEach((card, i) => (byMob[card.color] ||= []).push(i));
    return Object.values(byMob);
};

describe('createDeck', () => {
    afterEach(() => random.use());

    it('deals each chosen mob twice', () => {
        const deck = createDeck(3);
        expect(deck).toHaveLength(6);
        pairsOf(deck).forEach((pair) => expect(pair).toHaveLength(2));
        expect(deck.map((card) => card.id)).toEqual([0, 1, 2, 3, 4, 5]);
    });
});

describe('MemoryGame', () => {
    let deck;

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        random.use(() => 0.3);
        deck = createDeck(3);
    });

    afterEach(() => {
        random.use();
        vi.useRealTimers();
        vi.clearAllMocks();
    });

    const flip = (index) => {
        act(() => fireEvent.click(cards()[index]));
    };

    const findEveryPair = () =>
        pairsOf(deck).forEach(([a, b]) => {
            flip(a);
            flip(b);
            act(() => vi.advanceTimersByTime(300));
        });

    it('wins perfectly when every pair is found without a miss', () => {
        const onAnswer = vi.fn();
        render(<MemoryGame difficulty={1} themeData={themeData} onAnswer={onAnswer} />);
        findEveryPair();
        expect(playMatch).toHaveBeenCalledTimes(3);
        act(() => vi.advanceTimersByTime(500));
        expect(onAnswer).toHaveBeenCalledWith('PERFECT');
    });

    it('wins without perfect after a missed pair', () => {
        const onAnswer = vi.fn();
        render(<MemoryGame difficulty={1} themeData={themeData} onAnswer={onAnswer} />);
        const [[a], [b]] = pairsOf(deck);
        flip(a);
        flip(b);
        act(() => vi.advanceTimersByTime(300 + 500));
        findEveryPair();
        act(() => vi.advanceTimersByTime(500));
        expect(onAnswer).toHaveBeenCalledTimes(1);
        expect(onAnswer).toHaveBeenCalledWith('WIN');
    });

    it('turns a wrong pair back and ignores clicks meanwhile', () => {
        render(<MemoryGame difficulty={1} themeData={themeData} onAnswer={vi.fn()} />);
        const [[a], [b]] = pairsOf(deck);
        flip(a);
        flip(b);
        flip(pairsOf(deck)[2][0]);
        act(() => vi.advanceTimersByTime(300));
        expect(playMismatch).toHaveBeenCalled();
        expect(cards()[a].className).toContain('animate-shake-flipped');
        act(() => vi.advanceTimersByTime(500));
        expect(cards()[a].className).not.toContain('rotate-y-180');
    });

    it('ignores a second click on the same card', () => {
        render(<MemoryGame difficulty={1} themeData={themeData} onAnswer={vi.fn()} />);
        flip(0);
        flip(0);
        act(() => vi.advanceTimersByTime(300));
        expect(playMismatch).not.toHaveBeenCalled();
        expect(playMatch).not.toHaveBeenCalled();
    });

    it('falls back to the first difficulty for an unknown one', () => {
        render(<MemoryGame difficulty={99} themeData={themeData} onAnswer={vi.fn()} />);
        expect(cards()).toHaveLength(6);
    });
});
