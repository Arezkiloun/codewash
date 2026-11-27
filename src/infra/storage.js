// Single access point to the browser storage.
// Every key the game reads or writes is listed in STORAGE_KEYS: the save format is a public contract,
// so a key must never be renamed without a migration.

export const STORAGE_KEYS = {
    currentProfile: 'currentProfile_v1',
    profileNames: 'heroProfileNames_v1',
    parentStatus: 'heroParentStatus_v1',
    // Save of profile 1 before multi-profile support, still read as a fallback
    legacySave: 'heroSkills_v23',
    profileSave: (profileId) => `heroSkills_v23_p${profileId}`,
    borderEffect: (profileId) => `borderEffect_p${profileId}`,
    borderColor: (profileId) => `borderColor_p${profileId}`,
    phantomLastSpawn: 'phantomEvent_lastSpawn_v1',
    language: 'language_v1',
};

export const PROFILE_IDS = [1, 2, 3];

const SAVE_FORMAT_VERSION = 1;

const allKeys = () => [
    STORAGE_KEYS.currentProfile,
    STORAGE_KEYS.profileNames,
    STORAGE_KEYS.parentStatus,
    STORAGE_KEYS.legacySave,
    STORAGE_KEYS.phantomLastSpawn,
    STORAGE_KEYS.language,
    ...PROFILE_IDS.flatMap((id) => [
        STORAGE_KEYS.profileSave(id),
        STORAGE_KEYS.borderEffect(id),
        STORAGE_KEYS.borderColor(id),
    ]),
];

const parseOrRaw = (value) => {
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
};

export const createStorage = (backend) => ({
    get: (key) => backend.getItem(key),
    set: (key, value) => backend.setItem(key, String(value)),
    remove: (key) => backend.removeItem(key),

    // Raw save of a profile. Profile 1 falls back to the legacy single-profile save.
    getProfileSave(profileId) {
        const saved = backend.getItem(STORAGE_KEYS.profileSave(profileId));
        if (!saved && profileId === 1) return backend.getItem(STORAGE_KEYS.legacySave);
        return saved;
    },

    removeProfileSave(profileId) {
        backend.removeItem(STORAGE_KEYS.profileSave(profileId));
        if (profileId === 1) backend.removeItem(STORAGE_KEYS.legacySave);
    },

    // Every game value currently stored, JSON decoded when possible. Used to attach the game files to a bug report.
    exportSave() {
        const entries = {};
        allKeys().forEach((key) => {
            const value = backend.getItem(key);
            if (value !== null) entries[key] = parseOrRaw(value);
        });
        return { version: SAVE_FORMAT_VERSION, entries };
    },
});

export const storage = createStorage(globalThis.localStorage);
