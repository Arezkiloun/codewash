import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The sound manager keeps its volume and the BGM singleton at module level,
// so each test loads a fresh copy of the module.
const loadSoundManager = () => import('../../../src/infra/soundManager.js');

const BGM_TRACKS = [
    'assets/sounds/bgm/calm1.wav',
    'assets/sounds/bgm/calm2.wav',
    'assets/sounds/bgm/calm3.wav',
    'assets/sounds/bgm/piano1.wav',
    'assets/sounds/bgm/piano2.wav',
    'assets/sounds/bgm/piano3.wav',
];

let created;

class FakeAudio {
    constructor(src) {
        this.src = src;
        this.volume = 1;
        this.play = vi.fn(() => Promise.resolve());
        this.pause = vi.fn();
        this.addEventListener = vi.fn();
        created.push(this);
    }
}

beforeEach(() => {
    created = [];
    vi.resetModules();
    vi.stubGlobal('Audio', FakeAudio);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('sound effects', () => {
    it('starts at volume 0.5', async () => {
        const sound = await loadSoundManager();
        expect(sound.getSfxVolume()).toBe(0.5);
    });

    it('plays a UI sound at the current effect volume', async () => {
        const sound = await loadSoundManager();
        sound.setSfxVolume(0.8);
        sound.playClick();
        expect(created).toHaveLength(1);
        expect(created[0].src).toBe('assets/sounds/ui/click.wav');
        expect(created[0].volume).toBe(0.8);
        expect(created[0].play).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['playActionCardLeft', 'actioncard_left'],
        ['playActionCardRight', 'actioncard_right'],
        ['playDeath', 'death'],
        ['playFail', 'fail'],
        ['playLevelUp', 'levelup'],
        ['playNotification', 'notification'],
        ['playAchievement', 'notification'],
        ['playSuccessfulHit', 'successful_hit'],
    ])('%s plays %s.wav', async (helper, file) => {
        const sound = await loadSoundManager();
        sound[helper]();
        expect(created.map((audio) => audio.src)).toEqual([`assets/sounds/ui/${file}.wav`]);
    });

    it('plays nothing for an unknown UI sound', async () => {
        const sound = await loadSoundManager();
        sound.playUISound('does-not-exist');
        expect(created).toHaveLength(0);
    });

    it('lists the UI sound names', async () => {
        const sound = await loadSoundManager();
        expect(sound.UI_SOUND_NAMES).toEqual([
            'actioncard_left',
            'actioncard_right',
            'click',
            'death',
            'fail',
            'levelup',
            'notification',
            'successful_hit',
        ]);
    });
});

describe('mob sounds', () => {
    it.each([
        ['playMobHurt', 'Zombie', 'assets/sounds/mob/zombie/hurt.wav'],
        ['playMobDeath', 'Bunny', 'assets/sounds/mob/rabbit/death.wav'],
        ['playMobSay', 'Cow', 'assets/sounds/mob/cow/say.wav'],
        ['playMobHurt', 'Magma Cube', 'assets/sounds/mob/magmacube/hurt.wav'],
    ])('%s(%s) plays %s', async (helper, mob, src) => {
        const sound = await loadSoundManager();
        sound[helper](mob);
        expect(created.map((audio) => audio.src)).toEqual([src]);
    });

    it('plays nothing for an unmapped mob', async () => {
        const sound = await loadSoundManager();
        sound.playMobHurt('Unknown Mob');
        expect(created).toHaveLength(0);
    });

    it('uses the current effect volume', async () => {
        const sound = await loadSoundManager();
        sound.setSfxVolume(0.2);
        sound.playMobSay('Cow');
        expect(created[0].volume).toBe(0.2);
    });
});

describe('background music', () => {
    it('always returns the same manager', async () => {
        const sound = await loadSoundManager();
        expect(sound.getBGMManager()).toBe(sound.getBGMManager());
    });

    it('starts a track from the playlist at volume 0.3', async () => {
        const sound = await loadSoundManager();
        const bgm = sound.getBGMManager();
        bgm.play();
        expect(BGM_TRACKS).toContain(created[0].src);
        expect(created[0].volume).toBe(0.3);
        expect(bgm.isPlaying).toBe(true);
    });

    it('toggle pauses the track, then resumes it', async () => {
        const sound = await loadSoundManager();
        const bgm = sound.getBGMManager();
        bgm.play();
        bgm.toggle();
        expect(created[0].pause).toHaveBeenCalledTimes(1);
        expect(bgm.isPlaying).toBe(false);
        bgm.toggle();
        expect(created).toHaveLength(1);
        expect(created[0].play).toHaveBeenCalledTimes(2);
        expect(bgm.isPlaying).toBe(true);
    });

    it('setVolume updates the track being played', async () => {
        const sound = await loadSoundManager();
        const bgm = sound.getBGMManager();
        bgm.play();
        bgm.setVolume(0.6);
        expect(created[0].volume).toBe(0.6);
    });

    it('never picks the track that is already playing', async () => {
        const sound = await loadSoundManager();
        const bgm = sound.getBGMManager();
        bgm.currentTrackIndex = 2;
        for (const roll of [0, 0.5, 0.99]) {
            vi.spyOn(Math, 'random').mockReturnValue(roll);
            expect(bgm.getRandomTrack()).not.toBe(2);
        }
    });

    it('starts another track when the current one ends', async () => {
        const sound = await loadSoundManager();
        sound.getBGMManager().play();
        const [audio] = created;
        const previous = audio.src;
        const [, onEnded] = audio.addEventListener.mock.calls[0];
        onEnded();
        expect(audio.src).not.toBe(previous);
        expect(BGM_TRACKS).toContain(audio.src);
    });
});
