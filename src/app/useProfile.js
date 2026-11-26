// Profiles of the game: which one is loaded, its skills, theme, stats and cosmetics, and their saves.
// Everything a profile owns is read from and written to storage here, so App only shows and plays it.

import { useEffect, useRef, useState } from 'react';
import { storage, STORAGE_KEYS } from '../infra/storage';
import { clock } from '../infra/clock';
import {
    SAVE_VERSION,
    readProfileSummary,
    readSkills,
    readStats,
    readTheme,
    summarizeLevels,
} from '../domain/profileSave';
import { recordLoginDate } from '../domain/achievementUtils';
import { calculateMobHealth } from '../domain/gameUtils';

const DEFAULT_NAMES = { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' };
const DEFAULT_PARENT_STATUS = { 1: false, 2: false, 3: false };
const DEFAULT_BORDER = 'solid';
const DEFAULT_BORDER_COLOR = '#FFD700';

// A verified parent gets every skill maxed out
const PARENT_PRIVILEGE_LEVEL = 200;
const PARENT_PRIVILEGE_DIFFICULTY = 7;
const PARENT_PRIVILEGE_BADGES = [1, 2, 3, 4, 5, 6, 7, 8];

const readJson = (key, fallback) => {
    const saved = storage.get(key);
    return saved ? JSON.parse(saved) : fallback;
};

const loadSkills = (profileId) => readSkills(storage.getProfileSave(profileId));
const loadTheme = (profileId) => readTheme(storage.getProfileSave(profileId));
const loadStats = (profileId) => readStats(storage.getProfileSave(profileId));
const loadBorder = (profileId) => storage.get(STORAGE_KEYS.borderEffect(profileId)) || DEFAULT_BORDER;
const loadBorderColor = (profileId) => storage.get(STORAGE_KEYS.borderColor(profileId)) || DEFAULT_BORDER_COLOR;

const withParentPrivileges = (skills) => {
    const mobHealth = calculateMobHealth(PARENT_PRIVILEGE_DIFFICULTY, PARENT_PRIVILEGE_LEVEL);
    const updated = {};
    Object.keys(skills).forEach((skillId) => {
        updated[skillId] = {
            ...skills[skillId],
            level: PARENT_PRIVILEGE_LEVEL,
            difficulty: PARENT_PRIVILEGE_DIFFICULTY,
            earnedBadges: [...PARENT_PRIVILEGE_BADGES],
            mobHealth,
            mobMaxHealth: mobHealth,
        };
    });
    return updated;
};

export const useProfile = () => {
    const [currentProfile, setCurrentProfile] = useState(() =>
        storage.get(STORAGE_KEYS.currentProfile) ? parseInt(storage.get(STORAGE_KEYS.currentProfile)) : 1,
    );
    const [profileNames, setProfileNames] = useState(() => readJson(STORAGE_KEYS.profileNames, DEFAULT_NAMES));
    const [parentStatus, setParentStatus] = useState(() => readJson(STORAGE_KEYS.parentStatus, DEFAULT_PARENT_STATUS));
    const [skills, setSkills] = useState(() => loadSkills(currentProfile));
    const [activeTheme, setActiveTheme] = useState(() => loadTheme(currentProfile));
    const [stats, setStats] = useState(() => loadStats(currentProfile));
    const [selectedBorder, setSelectedBorder] = useState(() => loadBorder(currentProfile));
    const [borderColor, setBorderColor] = useState(() => loadBorderColor(currentProfile));
    const loginTrackedRef = useRef(false); // Today's login is recorded once per start

    useEffect(() => {
        const dataToSave = { version: SAVE_VERSION, skills, theme: activeTheme, stats };
        storage.set(STORAGE_KEYS.profileSave(currentProfile), JSON.stringify(dataToSave));
        storage.set(STORAGE_KEYS.currentProfile, currentProfile);
        storage.set(STORAGE_KEYS.profileNames, JSON.stringify(profileNames));
        storage.set(STORAGE_KEYS.parentStatus, JSON.stringify(parentStatus));
    }, [skills, currentProfile, activeTheme, profileNames, parentStatus, stats]);

    useEffect(() => {
        storage.set(STORAGE_KEYS.borderEffect(currentProfile), selectedBorder);
        storage.set(STORAGE_KEYS.borderColor(currentProfile), borderColor);
    }, [selectedBorder, borderColor, currentProfile]);

    useEffect(() => {
        if (loginTrackedRef.current) return;
        loginTrackedRef.current = true;

        const today = clock.today(); // Local day, YYYY-MM-DD
        if (!(stats.loginDates || []).includes(today)) {
            setStats((prev) => ({ ...prev, loginDates: recordLoginDate(prev.loginDates || [], today) }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Once on start, guarded by loginTrackedRef

    // Summary shown in the profile list. Live skills of the loaded profile include changes not saved yet
    const getProfileStats = (id, liveSkills = null) => {
        if (liveSkills) return { ...summarizeLevels(liveSkills), skills: liveSkills, theme: activeTheme };
        return readProfileSummary(storage.getProfileSave(id));
    };

    const switchProfile = (newId) => {
        setSkills(loadSkills(newId));
        setActiveTheme(loadTheme(newId));
        setStats(loadStats(newId));
        setSelectedBorder(loadBorder(newId));
        setBorderColor(loadBorderColor(newId));
        setCurrentProfile(newId);
    };

    const renameProfile = (id, newName) => {
        setProfileNames((prev) => ({ ...prev, [id]: newName }));
    };

    const verifyParent = (profileId, verified) => {
        setParentStatus((prev) => ({ ...prev, [profileId]: verified }));
        if (!verified || profileId !== currentProfile) return;

        setSkills(withParentPrivileges);
        // Force a re-render to ensure UI immediately reflects the new levels
        setTimeout(() => {
            setSkills((current) => ({ ...current }));
        }, 0);
    };

    // Erases the loaded profile (save, name, parent status) and restarts the game
    const resetProfile = () => {
        storage.removeProfileSave(currentProfile);

        const parentStatusObj = readJson(STORAGE_KEYS.parentStatus, { ...DEFAULT_PARENT_STATUS });
        parentStatusObj[currentProfile] = false;
        storage.set(STORAGE_KEYS.parentStatus, JSON.stringify(parentStatusObj));

        const profileNamesObj = readJson(STORAGE_KEYS.profileNames, { ...DEFAULT_NAMES });
        profileNamesObj[currentProfile] = `Player ${currentProfile}`;
        storage.set(STORAGE_KEYS.profileNames, JSON.stringify(profileNamesObj));

        window.location.reload();
    };

    return {
        currentProfile,
        profileNames,
        parentStatus,
        skills,
        setSkills,
        activeTheme,
        setActiveTheme,
        stats,
        setStats,
        selectedBorder,
        setSelectedBorder,
        borderColor,
        setBorderColor,
        getProfileStats,
        switchProfile,
        renameProfile,
        verifyParent,
        resetProfile,
    };
};
