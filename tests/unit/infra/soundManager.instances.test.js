import { describe, it, expect, vi } from 'vitest';
import { createSoundManager } from '../../../src/infra/soundManager.js';

const makeFakeAudio = () => {
    const created = [];
    const createAudio = vi.fn((src) => {
        const audio = {
            src,
            volume: 1,
            play: vi.fn(() => Promise.resolve()),
            pause: vi.fn(),
            addEventListener: vi.fn(),
        };
        created.push(audio);
        return audio;
    });
    return { createAudio, created };
};

describe('createSoundManager instances', () => {
    it('keeps the SFX volume separate between instances', () => {
        const a = createSoundManager({ createAudio: makeFakeAudio().createAudio });
        const b = createSoundManager({ createAudio: makeFakeAudio().createAudio });

        a.setSfxVolume(0.9);

        expect(a.getSfxVolume()).toBe(0.9);
        expect(b.getSfxVolume()).toBe(0.5);
    });

    it('plays a UI sound through the injected audio factory with the SFX volume', () => {
        const { createAudio, created } = makeFakeAudio();
        const manager = createSoundManager({ createAudio });
        manager.setSfxVolume(0.2);

        manager.playClick();

        expect(createAudio).toHaveBeenCalledWith('assets/sounds/ui/click.wav');
        expect(created[0].volume).toBe(0.2);
        expect(created[0].play).toHaveBeenCalledTimes(1);
    });

    it('uses injected UI sounds and reports their names', () => {
        const { createAudio } = makeFakeAudio();
        const manager = createSoundManager({
            createAudio,
            uiSounds: { custom: 'assets/sounds/ui/custom.wav' },
        });

        manager.playUISound('custom');

        expect(createAudio).toHaveBeenCalledWith('assets/sounds/ui/custom.wav');
        expect(manager.UI_SOUND_NAMES).toEqual(['custom']);
    });

    it('does not create audio for an unknown UI sound', () => {
        const { createAudio } = makeFakeAudio();
        const manager = createSoundManager({ createAudio });

        manager.playUISound('does_not_exist');

        expect(createAudio).not.toHaveBeenCalled();
    });

    it('plays mob sounds from the injected mob folder map', () => {
        const { createAudio } = makeFakeAudio();
        const manager = createSoundManager({
            createAudio,
            mobFolders: { Dragonling: 'dragonling' },
        });

        manager.playMobHurt('Dragonling');
        manager.playMobDeath('Dragonling');
        manager.playMobSay('Dragonling');

        expect(createAudio.mock.calls.map(([src]) => src)).toEqual([
            'assets/sounds/mob/dragonling/hurt.wav',
            'assets/sounds/mob/dragonling/death.wav',
            'assets/sounds/mob/dragonling/say.wav',
        ]);
    });

    it('does not play a mob sound that is missing from the injected map', () => {
        const { createAudio } = makeFakeAudio();
        const manager = createSoundManager({ createAudio, mobFolders: {} });

        manager.playMobHurt('Zombie');

        expect(createAudio).not.toHaveBeenCalled();
    });

    it('gives each instance its own BGM manager with the injected tracks', () => {
        const { createAudio, created } = makeFakeAudio();
        const tracks = ['assets/sounds/bgm/only.wav'];
        const a = createSoundManager({ createAudio, bgmTracks: tracks });
        const b = createSoundManager({ createAudio, bgmTracks: tracks });

        const bgmA = a.getBGMManager();

        expect(a.getBGMManager()).toBe(bgmA);
        expect(b.getBGMManager()).not.toBe(bgmA);

        bgmA.play();

        expect(created).toHaveLength(1);
        expect(created[0].src).toBe('assets/sounds/bgm/only.wav');
        expect(created[0].volume).toBe(0.3);
        expect(bgmA.isPlaying).toBe(true);
        expect(b.getBGMManager().isPlaying).toBe(false);
    });

    it('does not throw when the browser refuses playback', () => {
        const createAudio = vi.fn(() => ({
            volume: 1,
            play: vi.fn(() => Promise.reject(new Error('autoplay blocked'))),
            addEventListener: vi.fn(),
        }));
        const manager = createSoundManager({ createAudio });

        expect(() => manager.playFail()).not.toThrow();
    });
});
