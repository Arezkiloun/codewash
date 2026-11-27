import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playAxolotlNote, playMatch, playMismatch } from '@/games/sounds';
import { playClick } from '@/infra/soundManager';

vi.mock('@/infra/soundManager', () => ({ getSfxVolume: () => 0.4, playClick: vi.fn() }));

let played;

describe('games sounds', () => {
    beforeEach(() => {
        played = [];
        vi.stubGlobal(
            'Audio',
            class {
                constructor(src) {
                    this.src = src;
                    played.push(this);
                }
                play() {
                    return this.src.includes('missing') ? Promise.reject(new Error('404')) : Promise.resolve();
                }
            },
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    it('plays the match and mismatch sounds at the effects volume', () => {
        playMatch();
        playMismatch();
        expect(played.map((audio) => audio.volume)).toEqual([0.4, 0.4]);
        expect(played[0].src).not.toBe(played[1].src);
    });

    it('plays the note of each axolotl', () => {
        playAxolotlNote('Pink');
        expect(played[0].src).toBe('assets/sounds/axolotl/c4.wav');
    });

    it('falls back to the click sound without a note', () => {
        playAxolotlNote('Purple');
        expect(played).toHaveLength(0);
        expect(playClick).toHaveBeenCalled();
    });

    it('falls back to the click sound when the note fails to play', async () => {
        vi.stubGlobal(
            'Audio',
            class {
                play() {
                    return Promise.reject(new Error('404'));
                }
            },
        );
        playAxolotlNote('Cyan');
        await Promise.resolve();
        await Promise.resolve();
        expect(playClick).toHaveBeenCalled();
    });
});
