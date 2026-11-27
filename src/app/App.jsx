import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Menu, Sparkles, Gift, Maximize, Minimize, Settings, Bug } from 'lucide-react';

// Modules
import GlobalStyles from '../ui/common/GlobalStyles';
import SafeImage from '../ui/common/SafeImage';
import PixelHeart from '../ui/common/PixelHeart';
import ResetModal from '../ui/modals/ResetModal';
import BugReportModal from '../ui/modals/BugReportModal';
import SettingsDrawer from '../ui/drawers/SettingsDrawer';
import CosmeticsDrawer from '../ui/drawers/CosmeticsDrawer';
import MenuDrawer from '../ui/drawers/MenuDrawer';
import { logger } from '../infra/logger';
import SkillCard from '../games/SkillCard';
import PhantomEvent from '../games/PhantomEvent';
import AchievementToast from '../ui/common/AchievementToast';

// Utils & Constants
import { getMobForSkill, getEncounterType, calculateMobHealth } from '../domain/gameUtils';
import { THEME_CONFIG, SKILL_DATA, DIFFICULTY_CONTENT, HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS } from '../data/gameData';
import {
    getBGMManager,
    setSfxVolume,
    playActionCardLeft,
    playActionCardRight,
    playClick,
    playLevelUp,
    playNotification,
    playAchievement,
} from '../infra/soundManager';
import {
    getNewlyUnlockedAchievements,
    getNewTierAchievements,
    isAchievementUnlocked,
} from '../domain/achievementUtils';
import { useProfile } from './useProfile';
import { useBattle } from './useBattle';
import { useT } from '../i18n';
import LanguageMenu from '../i18n/LanguageMenu';

const App = () => {
    const {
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
    } = useProfile();
    const { t, tData } = useT();

    const [achievementToast, setAchievementToast] = useState(null);
    const [lootBox, setLootBox] = useState(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isCosmeticsOpen, setIsCosmeticsOpen] = useState(false);
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [isBugReportOpen, setIsBugReportOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [bgmVol, setBgmVol] = useState(0.3);
    const [sfxVol, setSfxVolState] = useState(0.5);
    const bgmManager = useRef(getBGMManager());

    // Calculate unlocked borders based on earned badges (memoized)
    const unlockedBorders = React.useMemo(() => {
        const unlockedBadges = new Set();
        // Tier to badge name mapping
        const tierToBadge = ['Wood', 'Stone', 'Gold', 'Iron', 'Emerald', 'Diamond', 'Netherite', 'Obsidian'];

        Object.values(skills).forEach((skill) => {
            if (skill.earnedBadges && Array.isArray(skill.earnedBadges)) {
                skill.earnedBadges.forEach((tier) => {
                    // Convert tier number to badge name (tier 1 = Wood = index 0)
                    if (tier >= 1 && tier <= 8) {
                        unlockedBadges.add(tierToBadge[tier - 1]);
                    }
                });
            }
            // Check for Star badge (level 180+) - this is awarded separately
            if (skill.level >= 180) {
                unlockedBadges.add('Star');
            }
        });
        return Array.from(unlockedBadges);
    }, [skills]);

    // Calculate unlocked achievements (memoized)
    const unlockedAchievements = React.useMemo(() => {
        const unlocked = [];
        const achievementIds = ['speed_demon', 'world_ender', 'monster_manual', 'perfectionist', 'full_set'];

        achievementIds.forEach((id) => {
            if (isAchievementUnlocked(id, stats, skills)) {
                unlocked.push(id);
            }
        });

        return unlocked;
    }, [stats, skills]);

    // Update BGM volume
    useEffect(() => {
        bgmManager.current.setVolume(bgmVol);
    }, [bgmVol]);

    // Update SFX volume in sound manager
    useEffect(() => {
        setSfxVolume(sfxVol);
    }, [sfxVol]);

    // Listen for fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);

    // Start BGM on first user interaction
    const startBGM = useCallback(() => {
        if (!bgmManager.current.isPlaying) {
            bgmManager.current.play();
        }
    }, []);

    // Toggle fullscreen mode
    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch((err) => {
                logger.warn('Failed to enter fullscreen:', err);
            });
        } else {
            document.exitFullscreen().catch((err) => {
                logger.warn('Failed to exit fullscreen:', err);
            });
        }
        playClick();
    };

    // Check for achievement unlocks
    const checkAchievements = useCallback((oldStats, newStats, oldSkills, newSkills) => {
        // Check for newly unlocked one-time achievements
        const newlyUnlocked = getNewlyUnlockedAchievements(oldStats, newStats, oldSkills, newSkills);

        // Check for tiered achievement progress
        const newTiers = getNewTierAchievements(oldStats, newStats, oldSkills, newSkills);

        // Show toast for the first achievement/tier unlocked
        if (newlyUnlocked.length > 0) {
            // Show first newly unlocked achievement
            setAchievementToast({ achievementId: newlyUnlocked[0], tierIndex: null });
            playAchievement();
        } else if (newTiers.length > 0) {
            // Show first new tier
            setAchievementToast({
                achievementId: newTiers[0].achievementId,
                tierIndex: newTiers[0].tierIndex,
            });
            playAchievement();
        }
    }, []);

    // Applies a change to the stats, then checks the achievements it unlocks.
    // Kept out of the state updaters: React runs those twice in strict mode.
    const updateStats = useCallback(
        (change, newSkills = skills) => {
            const newStats = change(stats);
            setStats(change);
            setTimeout(() => {
                checkAchievements(stats, newStats, skills, newSkills);
            }, 100);
        },
        [stats, skills, setStats, checkAchievements],
    );

    const {
        playerHealth,
        battlingSkillId,
        challengeData,
        damageNumbers,
        showDeathOverlay,
        showLevelRestored,
        bossHealing,
        isListening,
        spokenText,
        toggleListening,
        handleSuccessHit,
        startBattle,
        endBattle,
    } = useBattle({ skills, setSkills, updateStats, startBGM, showLoot: setLootBox });

    // Helper function to set difficulty for a specific skill
    const setSkillDifficulty = (skillId, newDiff) => {
        setSkills((prev) => {
            const current = prev[skillId];
            const newMobMaxHealth = calculateMobHealth(newDiff);
            return {
                ...prev,
                [skillId]: {
                    ...current,
                    difficulty: newDiff,
                    mobHealth: newMobMaxHealth,
                    mobMaxHealth: newMobMaxHealth,
                },
            };
        });
    };

    // Wrapper for setActiveTheme to track theme changes
    const handleThemeChange = useCallback(
        (newTheme) => {
            if (newTheme !== activeTheme) {
                setActiveTheme(newTheme);
                updateStats((prevStats) => ({ ...prevStats, themeChanges: (prevStats.themeChanges || 0) + 1 }));
            }
        },
        [activeTheme, setActiveTheme, updateStats],
    );

    // Wrapper for setSelectedBorder to track border changes
    const handleBorderChange = useCallback(
        (newBorder) => {
            if (newBorder !== selectedBorder) {
                setSelectedBorder(newBorder);
                updateStats((prevStats) => ({ ...prevStats, borderChanges: (prevStats.borderChanges || 0) + 1 }));
            }
        },
        [selectedBorder, setSelectedBorder, updateStats],
    );

    // Award a free level from phantom click
    const handlePhantomLevelAward = (skillId) => {
        if (!skillId) return;

        // Play level up sound
        playLevelUp();

        setSkills((prev) => {
            const current = prev[skillId];
            return {
                ...prev,
                [skillId]: {
                    ...current,
                    level: current.level + 1,
                },
            };
        });

        // Show celebration notification
        const skillConfig = SKILL_DATA.find((s) => s.id === skillId);
        if (skillConfig) {
            setLootBox({
                level: skills[skillId].level + 1,
                skillName: skillConfig.fantasyName,
                item: 'Phantom Bonus!',
                img: HOSTILE_MOBS['Phantom'],
            });
            playNotification();
        }
    };

    const handleSwitchProfile = (newId) => {
        if (newId === currentProfile) return;
        playClick();
        switchProfile(newId);
    };

    useEffect(() => {
        if (lootBox) setTimeout(() => setLootBox(null), 4000);
    }, [lootBox]);

    // Achievement toast auto-dismiss
    useEffect(() => {
        if (achievementToast) {
            setTimeout(() => setAchievementToast(null), 6000);
        }
    }, [achievementToast]);

    const getVisibleItems = () => {
        const items = [];
        // Generate 7 items: 5 visible cards (offsets -2 to +2) + 2 hidden positions (±3) for smooth entry/exit animation
        for (let i = -3; i <= 3; i++) {
            let idx = selectedIndex + i;
            let dataIndex = idx % SKILL_DATA.length;
            if (dataIndex < 0) dataIndex += SKILL_DATA.length;
            items.push({ ...SKILL_DATA[dataIndex], offset: i, key: idx });
        }
        return items;
    };
    const currentThemeData = THEME_CONFIG[activeTheme] || THEME_CONFIG.minecraft;
    const containerStyle = { ...currentThemeData.style, fontFamily: '"VT323", monospace' };

    // Drag handlers for carousel navigation
    const handleDragStart = (clientX) => {
        if (battlingSkillId) return;
        setIsDragging(true);
        setDragStartX(clientX);
    };
    const handleDragMove = (clientX) => {
        if (!isDragging || battlingSkillId) return;
        const diff = dragStartX - clientX;
        if (Math.abs(diff) >= 100) {
            if (diff > 0) {
                setSelectedIndex((p) => p + 1);
                playActionCardRight();
            } else {
                setSelectedIndex((p) => p - 1);
                playActionCardLeft();
            }
            setIsDragging(false);
        }
    };
    const handleDragEnd = () => {
        setIsDragging(false);
    };
    const handleCardClick = (offset) => {
        if (battlingSkillId || offset === 0) return;
        setSelectedIndex((p) => p + offset);
        if (offset > 0) {
            playActionCardRight();
        } else {
            playActionCardLeft();
        }
    };

    // Helper to get the aura for the current mob encounter
    const getAuraForSkill = (skillConfig, userSkill) => {
        // Memory and Cleaning don't use auras
        if (skillConfig.id === 'memory' || skillConfig.id === 'cleaning') {
            return null;
        }

        const encounterType = getEncounterType(userSkill.level);

        if (encounterType === 'boss') {
            return userSkill.currentBossAura;
        }

        if (encounterType === 'miniboss') {
            return userSkill.currentMinibossAura;
        }

        return userSkill.currentMobAura || null;
    };

    return (
        <div
            className="min-h-screen overflow-hidden relative flex flex-col bg-cover bg-center bg-no-repeat font-sans text-stone-100"
            style={containerStyle}
        >
            <GlobalStyles />
            <div className="absolute inset-0 bg-black/30 pointer-events-none z-0"></div>

            {/* Top Left Buttons */}
            {/* Button dimensions: p-3 (12px) + icon(48px) + p-3 (12px) + border-2*2 (4px) = 76px + 8px gap = 84px spacing */}
            <button
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsCosmeticsOpen(false);
                    setIsSettingsOpen(true);
                    playClick();
                }}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
                aria-label={t('app.settings')}
                style={{ top: '24px', left: '24px' }}
            >
                <Settings size={48} className="text-slate-400" />
            </button>
            <button
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsSettingsOpen(false);
                    setIsCosmeticsOpen(true);
                    playClick();
                }}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
                aria-label={t('app.cosmetics')}
                style={{ top: '24px', left: 'calc(24px + 76px + 12px)' }}
            >
                <Sparkles size={48} className="text-purple-400" />
            </button>
            <LanguageMenu style={{ top: '24px', left: 'calc(24px + 2 * (76px + 12px))' }} onToggle={playClick} />

            {/* Player Health Display - Centered */}
            <div
                className="absolute z-40 flex gap-1.5"
                style={{ bottom: '20px', left: '50%', transform: 'translateX(-50%)' }}
            >
                {Array(10)
                    .fill(0)
                    .map((_, i) => (
                        <PixelHeart key={i} size={48} filled={i < playerHealth} />
                    ))}
            </div>

            {/* Cosmetics drawer overlay - click to close */}
            {isCosmeticsOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    onClick={() => {
                        setIsCosmeticsOpen(false);
                        playClick();
                    }}
                />
            )}
            <CosmeticsDrawer
                isOpen={isCosmeticsOpen}
                activeTheme={activeTheme}
                setActiveTheme={handleThemeChange}
                selectedBorder={selectedBorder}
                setSelectedBorder={handleBorderChange}
                borderColor={borderColor}
                setBorderColor={setBorderColor}
                unlockedBorders={unlockedBorders}
                unlockedAchievements={unlockedAchievements}
            />

            {/* Settings drawer overlay - click to close */}
            {isSettingsOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    onClick={() => {
                        setIsSettingsOpen(false);
                        playClick();
                    }}
                />
            )}
            <SettingsDrawer
                isOpen={isSettingsOpen}
                onReset={() => setIsResetOpen(true)}
                bgmVol={bgmVol}
                setBgmVol={setBgmVol}
                sfxVol={sfxVol}
                setSfxVol={setSfxVolState}
                currentProfile={currentProfile}
                onSwitchProfile={handleSwitchProfile}
                profileNames={profileNames}
                onRenameProfile={renameProfile}
                getProfileStats={getProfileStats}
                parentStatus={parentStatus}
                onParentVerified={verifyParent}
                currentSkills={skills}
            />
            <ResetModal isOpen={isResetOpen} onClose={() => setIsResetOpen(false)} onConfirm={resetProfile} />
            <BugReportModal isOpen={isBugReportOpen} onClose={() => setIsBugReportOpen(false)} />

            {/* Top Right Buttons */}
            {/* Button dimensions: p-3 (12px) + icon(48px) + p-3 (12px) + border-2*2 (4px) = 76px + 8px gap = 84px spacing */}
            <button
                onClick={toggleFullscreen}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
                style={{ top: '24px', right: 'calc(24px + 76px + 12px)' }}
                aria-label={t(isFullscreen ? 'app.exitFullscreen' : 'app.enterFullscreen')}
                title={t(isFullscreen ? 'app.exitFullscreen' : 'app.enterFullscreen')}
            >
                {isFullscreen ? <Minimize size={48} /> : <Maximize size={48} />}
            </button>
            <button
                onClick={() => {
                    setIsSettingsOpen(false);
                    setIsCosmeticsOpen(false);
                    setIsMenuOpen(true);
                    playClick();
                }}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
                aria-label={t('app.menu')}
                style={{ top: '24px', right: '24px' }}
            >
                <Menu size={48} />
            </button>

            {/* Achievement drawer overlay - click to close */}
            {isMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    onClick={() => {
                        setIsMenuOpen(false);
                        playClick();
                    }}
                />
            )}
            <MenuDrawer isOpen={isMenuOpen} skills={skills} stats={stats} />

            {/* Bottom Right Bug Report Button */}
            <button
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsCosmeticsOpen(false);
                    setIsSettingsOpen(false);
                    setIsBugReportOpen(true);
                    playClick();
                }}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
                aria-label={t('app.bugReport')}
                style={{ bottom: '24px', right: '24px' }}
            >
                <Bug size={48} className="text-red-400" />
            </button>

            {/* Backdrop overlay when battling - click to exit */}
            {battlingSkillId && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        minWidth: '100vw',
                        minHeight: '100vh',
                    }}
                    onClick={endBattle}
                />
            )}
            <main className="flex-1 relative flex flex-col items-center justify-center w-full">
                <div className="z-10 relative mb-[-30px] md:mb-[-50px] pointer-events-none opacity-90">
                    <SafeImage
                        src={currentThemeData.assets.logo}
                        fallbackSrc="https://placehold.co/800x300/333/FFD700?text=LOGO+PLACEHOLDER&font=monsterrat"
                        alt={t('app.gameLogo')}
                        className="w-[480px] md:w-[720px] lg:w-[960px] object-contain drop-shadow-2xl"
                    />
                </div>
                <h1
                    className="text-9xl text-yellow-400 tracking-widest uppercase mt-[-20px] mb-[95px] z-20 relative drop-shadow-[4px_4px_0_#000]"
                    style={{ textShadow: '6px 6px 0 #000' }}
                >
                    Level Up!
                </h1>

                {/* Left Chevron - Parenthesis style with gradient fade */}
                <button
                    onClick={() => {
                        setSelectedIndex((p) => p - 1);
                        playActionCardLeft();
                    }}
                    aria-label={t('app.previous')}
                    className="flex absolute left-0 z-30 items-center justify-center h-full"
                    style={{
                        background: 'linear-gradient(to right, rgba(100, 100, 100, 0.6), transparent)',
                        width: '80px',
                        padding: '0',
                    }}
                >
                    <svg
                        width="60"
                        height="450"
                        viewBox="0 0 60 450"
                        className="animate-chevron-left"
                        style={{ opacity: 0.8 }}
                    >
                        <path
                            d="M 50 25 Q 15 225 50 425"
                            stroke="rgba(150, 150, 150, 0.9)"
                            strokeWidth="8"
                            fill="none"
                            strokeLinecap="round"
                        />
                    </svg>
                </button>

                {/* Right Chevron - Parenthesis style with gradient fade */}
                <button
                    onClick={() => {
                        setSelectedIndex((p) => p + 1);
                        playActionCardRight();
                    }}
                    aria-label={t('app.next')}
                    className="flex absolute right-0 z-30 items-center justify-center h-full"
                    style={{
                        background: 'linear-gradient(to left, rgba(100, 100, 100, 0.6), transparent)',
                        width: '80px',
                        padding: '0',
                    }}
                >
                    <svg
                        width="60"
                        height="450"
                        viewBox="0 0 60 450"
                        className="animate-chevron-right"
                        style={{ opacity: 0.8 }}
                    >
                        <path
                            d="M 10 25 Q 45 225 10 425"
                            stroke="rgba(150, 150, 150, 0.9)"
                            strokeWidth="8"
                            fill="none"
                            strokeLinecap="round"
                        />
                    </svg>
                </button>
                <div
                    className={`relative w-full flex items-center justify-center perspective-1000 h-[650px] mb-12 ${battlingSkillId ? 'z-50' : ''}`}
                    style={{ cursor: battlingSkillId ? 'default' : isDragging ? 'grabbing' : 'grab' }}
                    onMouseDown={(e) => handleDragStart(e.clientX)}
                    onMouseMove={(e) => handleDragMove(e.clientX)}
                    onMouseUp={handleDragEnd}
                    onMouseLeave={handleDragEnd}
                    onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
                    onTouchMove={(e) => {
                        e.preventDefault();
                        handleDragMove(e.touches[0].clientX);
                    }}
                    onTouchEnd={handleDragEnd}
                >
                    {getVisibleItems().map((item) => {
                        const isItemBattling = item.offset === 0 && battlingSkillId === item.id;
                        // Calculate curved positioning based on offset
                        const getVerticalOffset = (offset) => {
                            if (offset === 0) return -55; // Center card lowered by 5px (was -60)
                            if (Math.abs(offset) === 1) return -30; // Adjacent cards at intermediate height
                            if (Math.abs(offset) === 2) return 20; // Outer cards at lowest position
                            return 75; // Hidden positions (±3) - off-screen, continuing the parabolic curve
                        };
                        const translateY = getVerticalOffset(item.offset);
                        // Add subtle rotation for 3D effect - negative values warp outward
                        const rotateX =
                            Math.abs(item.offset) === 3
                                ? -12
                                : Math.abs(item.offset) === 2
                                  ? -8
                                  : Math.abs(item.offset) === 1
                                    ? -4
                                    : 0;

                        return (
                            <div
                                key={item.key}
                                className="absolute transition-all duration-500 ease-out"
                                style={{
                                    transform: `translateX(${item.offset * 320}px) translateY(${translateY}px) rotateX(${rotateX}deg) scale(${item.offset === 0 ? 1.1 : 0.85})`,
                                    opacity:
                                        item.offset === 0
                                            ? 1
                                            : Math.abs(item.offset) === 3
                                              ? 0
                                              : Math.abs(item.offset) === 2
                                                ? 0.3
                                                : 0.6,
                                    zIndex: isItemBattling ? 50 : item.offset === 0 ? 20 : 10 - Math.abs(item.offset),
                                    filter: item.offset === 0 ? 'none' : 'brightness(0.5) blur(1px)',
                                    cursor: item.offset !== 0 && !battlingSkillId ? 'pointer' : 'default',
                                    // Smooth entry/exit transitions along the parabola
                                    transitionTimingFunction: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
                                }}
                                onClick={() => handleCardClick(item.offset)}
                            >
                                <SkillCard
                                    config={item}
                                    data={skills[item.id]}
                                    themeData={currentThemeData}
                                    isCenter={item.offset === 0}
                                    isBattling={item.offset === 0 && battlingSkillId === item.id}
                                    mobName={getMobForSkill(item, skills[item.id])}
                                    mobAura={getAuraForSkill(item, skills[item.id])}
                                    challenge={challengeData}
                                    isListening={isListening}
                                    spokenText={spokenText}
                                    damageNumbers={damageNumbers.filter((d) => d.skillId === item.id)}
                                    onStartBattle={() => startBattle(item.id)}
                                    onEndBattle={endBattle}
                                    onMathSubmit={(val) => handleSuccessHit(item.id, val)}
                                    onMicClick={() => toggleListening(item.id)}
                                    difficulty={skills[item.id].difficulty || 1}
                                    setDifficulty={(newDiff) => setSkillDifficulty(item.id, newDiff)}
                                    unlockedDifficulty={Math.min(7, Math.floor(skills[item.id].level / 20) + 1)}
                                    selectedBorder={selectedBorder}
                                    borderColor={borderColor}
                                    bossHealing={bossHealing === item.id}
                                />
                            </div>
                        );
                    })}
                </div>
            </main>
            {lootBox && (
                <div className="fixed bottom-8 left-1/2 z-50 animate-toast w-full max-w-2xl pointer-events-none transform -translate-x-1/2">
                    <div className="bg-black/80 border-4 border-yellow-500 rounded-full p-4 px-12 flex items-center justify-between shadow-[0_0_30px_rgba(255,215,0,0.6)] backdrop-blur-md mx-4">
                        <div className="flex items-center gap-4">
                            <div className="bg-yellow-500/20 p-3 rounded-full border-2 border-yellow-400">
                                <Gift size={32} className="text-yellow-300 animate-bounce" />
                            </div>
                            <div className="text-left">
                                <h2 className="text-2xl text-yellow-400 font-bold leading-none mb-1">
                                    {t('app.levelReached', { params: { level: lootBox.level } })}
                                </h2>
                                <p className="text-stone-300 text-sm">{tData(lootBox.skillName)}</p>
                            </div>
                        </div>
                        <div className="text-right pl-8 border-l-2 border-stone-600 flex items-center gap-4">
                            <SafeImage src={lootBox.img} alt={t('app.badge')} className="w-12 h-12 object-contain" />
                            <div>
                                <p className="text-stone-400 text-xs uppercase tracking-wider">{t('app.unlocked')}</p>
                                <p className="text-2xl text-green-400 font-bold">{tData(lootBox.item)}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Achievement Toast */}
            {achievementToast && (
                <AchievementToast
                    achievementId={achievementToast.achievementId}
                    tierIndex={achievementToast.tierIndex}
                />
            )}

            {/* Death Overlay - Minecraft-style YOU DIED screen */}
            {showDeathOverlay && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-red-900/60 animate-pulse pointer-events-none">
                    <div className="text-center">
                        <h1
                            className="text-8xl font-bold text-red-500 drop-shadow-[0_0_20px_rgba(255,0,0,0.8)]"
                            style={{ textShadow: '4px 4px 0 #000, -2px -2px 0 #000' }}
                        >
                            {t('app.youDied')}
                        </h1>
                        <p className="text-2xl text-red-300 mt-4">{t('app.levelLost')}</p>
                        <p className="text-lg text-stone-400 mt-2">{t('app.rest')}</p>
                    </div>
                </div>
            )}

            {/* Level Restored celebration */}
            {showLevelRestored && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
                    <div className="text-center animate-bounce">
                        <h1
                            className="text-6xl font-bold text-green-400 drop-shadow-[0_0_20px_rgba(0,255,0,0.8)]"
                            style={{ textShadow: '4px 4px 0 #000' }}
                        >
                            {t('app.levelRestored')}
                        </h1>
                        <p className="text-2xl text-yellow-400 mt-4">{t('app.welcomeBack')}</p>
                    </div>
                </div>
            )}

            {/* Phantom Fly-By Bonus Event */}
            <PhantomEvent
                battlingSkillId={battlingSkillId}
                onAwardLevel={handlePhantomLevelAward}
                onPhantomCaught={() =>
                    updateStats((prevStats) => ({ ...prevStats, phantomsCaught: (prevStats.phantomsCaught || 0) + 1 }))
                }
            />
        </div>
    );
};

export default App;
