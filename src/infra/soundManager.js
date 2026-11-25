/**
 * Sound Manager Utility
 * Centralized sound management for the game including BGM shuffle, UI sounds, and mob sounds.
 */

// BGM tracks discovered from public/assets/sounds/bgm/
const BGM_TRACKS = [
    'assets/sounds/bgm/calm1.wav',
    'assets/sounds/bgm/calm2.wav',
    'assets/sounds/bgm/calm3.wav',
    'assets/sounds/bgm/piano1.wav',
    'assets/sounds/bgm/piano2.wav',
    'assets/sounds/bgm/piano3.wav',
];

// UI sound paths
const UI_SOUNDS = {
    actioncard_left: 'assets/sounds/ui/actioncard_left.wav',
    actioncard_right: 'assets/sounds/ui/actioncard_right.wav',
    click: 'assets/sounds/ui/click.wav',
    death: 'assets/sounds/ui/death.wav',
    fail: 'assets/sounds/ui/fail.wav',
    levelup: 'assets/sounds/ui/levelup.wav',
    notification: 'assets/sounds/ui/notification.wav',
    successful_hit: 'assets/sounds/ui/successful_hit.wav',
};

// Mob name to folder name mapping (handles differences between display names and folder names)
const MOB_FOLDER_MAP = {
    // Hostile mobs
    Zombie: 'zombie',
    Creeper: 'creeper',
    Skeleton: 'skeleton',
    Spider: 'spider',
    Enderman: 'endermen',
    Blaze: 'blaze',
    Ghast: 'ghast',
    Slime: 'slime',
    Phantom: 'phantom',
    Piglin: 'piglin',
    Hoglin: 'hoglin',
    Drowned: 'drowned',
    Pillager: 'pillager',
    Evoker: 'evoker',
    Guardian: 'guardian',
    'Magma Cube': 'magmacube',
    Witch: 'witch',
    // Boss mobs
    'Ender Dragon': 'enderdragon',
    Wither: 'wither',
    Warden: 'warden',
    // Miniboss mobs
    'Elder Guardian': 'elderguardian',
    Ravager: 'ravager',
    'Wither Skeleton': 'wither_skeleton',
    Creaking: 'creaking',
    // Friendly mobs
    Cat: 'cat',
    Chicken: 'chicken',
    Cow: 'cow',
    Pig: 'pig',
    Sheep: 'sheep',
    Wolf: 'wolf',
    Dolphin: 'dolphin',
    Fox: 'fox',
    Panda: 'panda',
    Parrot: 'parrot',
    Horse: 'horse',
    Turtle: 'turtle',
    Rabbit: 'rabbit',
    Bunny: 'rabbit',
    Mooshroom: 'mooshroom',
    'Polar Bear': 'polarbear',
    Llama: 'llama',
    Bat: 'bat',
    Bee: 'bee',
    Villager: 'villager',
    'Iron Golem': 'irongolem',
    'Wandering Trader': 'wandering_trader',
    Strider: 'strider',
};

const defaultCreateAudio = (src) => new Audio(src);

// Class for managing BGM playback with shuffle
class BGMManager {
    constructor({ createAudio, tracks }) {
        this.createAudio = createAudio;
        this.audio = null;
        this.volume = 0.3;
        this.isPlaying = false;
        this.currentTrackIndex = -1;
        this.tracks = [...tracks];
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.audio) {
            this.audio.volume = vol;
        }
    }

    getRandomTrack() {
        // Get a random track that's different from the current one
        const availableIndices = this.tracks.map((_, i) => i).filter((i) => i !== this.currentTrackIndex);

        // If only one track or no other tracks available, return current
        if (availableIndices.length === 0) {
            return this.currentTrackIndex >= 0 ? this.currentTrackIndex : 0;
        }

        const randomIndex = Math.floor(Math.random() * availableIndices.length);
        return availableIndices[randomIndex];
    }

    play() {
        if (!this.audio) {
            this.currentTrackIndex = this.getRandomTrack();
            this.audio = this.createAudio(this.tracks[this.currentTrackIndex]);
            this.audio.volume = this.volume;

            // When a track ends, play a new random track
            this.audio.addEventListener('ended', () => {
                this.playNextTrack();
            });
        }

        this.audio.play().catch(() => {});
        this.isPlaying = true;
    }

    playNextTrack() {
        this.currentTrackIndex = this.getRandomTrack();
        if (this.audio) {
            this.audio.src = this.tracks[this.currentTrackIndex];
            this.audio.volume = this.volume; // Ensure volume is set for new track
            this.audio.play().catch(() => {});
        }
    }

    pause() {
        if (this.audio) {
            this.audio.pause();
            this.isPlaying = false;
        }
    }

    toggle() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }
}

/**
 * Create a sound manager. Each instance owns its SFX volume and BGM state,
 * so tests can build fresh instances with a fake audio factory.
 * @param {object} [options]
 * @param {(src: string) => object} [options.createAudio] - Builds an audio element for a path
 * @param {string[]} [options.bgmTracks] - BGM track paths
 * @param {Record<string, string>} [options.uiSounds] - UI sound name to path
 * @param {Record<string, string>} [options.mobFolders] - Mob display name to folder name
 */
export const createSoundManager = ({
    createAudio = defaultCreateAudio,
    bgmTracks = BGM_TRACKS,
    uiSounds = UI_SOUNDS,
    mobFolders = MOB_FOLDER_MAP,
} = {}) => {
    // SFX volume (separate from BGM)
    let sfxVolume = 0.5;
    let bgmManager = null;

    const getBGMManager = () => {
        if (!bgmManager) {
            bgmManager = new BGMManager({ createAudio, tracks: bgmTracks });
        }
        return bgmManager;
    };

    const setSfxVolume = (vol) => {
        sfxVolume = vol;
    };

    const getSfxVolume = () => sfxVolume;

    const playSfx = (path) => {
        const audio = createAudio(path);
        audio.volume = sfxVolume;
        audio.play().catch(() => {});
    };

    /**
     * Play a UI sound
     * @param {string} soundName - Name of the UI sound (click, death, fail, levelup, etc.)
     */
    const playUISound = (soundName) => {
        const path = uiSounds[soundName];
        if (!path) return;
        playSfx(path);
    };

    // Only explicit mappings are used, to avoid loading non-existent files
    const playMobSound = (mobName, fileName) => {
        const folder = mobFolders[mobName];
        if (!folder) return;
        // Standardized naming: hurt.wav, death.wav, say.wav in each mob folder
        playSfx(`assets/sounds/mob/${folder}/${fileName}`);
    };

    return {
        getBGMManager,
        setSfxVolume,
        getSfxVolume,
        playUISound,
        playActionCardLeft: () => playUISound('actioncard_left'),
        playActionCardRight: () => playUISound('actioncard_right'),
        playClick: () => playUISound('click'),
        playDeath: () => playUISound('death'),
        playFail: () => playUISound('fail'),
        playLevelUp: () => playUISound('levelup'),
        playNotification: () => playUISound('notification'),
        playSuccessfulHit: () => playUISound('successful_hit'),
        // Achievement unlocks reuse the notification sound
        playAchievement: () => playUISound('notification'),
        playMobHurt: (mobName) => playMobSound(mobName, 'hurt.wav'),
        playMobDeath: (mobName) => playMobSound(mobName, 'death.wav'),
        playMobSay: (mobName) => playMobSound(mobName, 'say.wav'),
        UI_SOUND_NAMES: Object.keys(uiSounds),
    };
};

// Default instance used by the game; the named exports below keep existing imports working
const defaultSoundManager = createSoundManager();

export const {
    getBGMManager,
    setSfxVolume,
    getSfxVolume,
    playUISound,
    playActionCardLeft,
    playActionCardRight,
    playClick,
    playDeath,
    playFail,
    playLevelUp,
    playNotification,
    playSuccessfulHit,
    playAchievement,
    playMobHurt,
    playMobDeath,
    playMobSay,
    UI_SOUND_NAMES,
} = defaultSoundManager;
