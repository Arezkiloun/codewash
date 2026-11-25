import React, { useEffect, useMemo, useState } from 'react';
import SafeImage from '../../ui/common/SafeImage';
import { BASE_ASSETS, DIFFICULTY_CONTENT } from '../../data/gameData';
import { random } from '../../infra/random';
import { playAxolotlNote, playMatch, playMismatch } from '../sounds';
import { getTempoDelays } from './tempo';
import { useT } from '../../i18n';

// Pause before the sequence plays, after a round is won, and before the damage counts (ms)
const START_DELAY = 500;
const NEXT_ROUND_DELAY = 800;
const DAMAGE_DELAY = 300;
// Axolotls are placed on a circle of this radius, in a 240 px square
const CIRCLE_RADIUS = 85;

// Next sequence: one more axolotl, or a whole new sequence one longer at the top difficulty
const nextSequence = (sequence, colors, resetEachRound) =>
    resetEachRound
        ? Array.from({ length: sequence.length + 1 }, () => random.pick(colors))
        : [...sequence, random.pick(colors)];

const axolotlPosition = (index, count) => {
    const angle = ((index * 360) / count - 90) * (Math.PI / 180);
    return { left: 120 + CIRCLE_RADIUS * Math.cos(angle) - 40, top: 120 + CIRCLE_RADIUS * Math.sin(angle) - 40 };
};

// Patterns battle (Simon says): repeat the axolotls in the order they light up.
// Each round won deals more damage; a wrong axolotl ends the game until Retry.
const PatternsGame = ({ difficulty, onAnswer }) => {
    const { t } = useT();
    const config = DIFFICULTY_CONTENT.patterns[difficulty] || DIFFICULTY_CONTENT.patterns[1];
    const colors = useMemo(() => {
        const all = Object.keys(BASE_ASSETS.axolotls);
        return all.slice(0, Math.min(config.axolotlCount || 2, all.length));
    }, [config.axolotlCount]);
    const [sequence, setSequence] = useState(() => [random.pick(colors)]);
    const [playerIndex, setPlayerIndex] = useState(0);
    const [isShowingSequence, setIsShowingSequence] = useState(true);
    const [completedRounds, setCompletedRounds] = useState(0);
    const [litAxolotl, setLitAxolotl] = useState(null);
    const [isActive, setIsActive] = useState(true);

    // Lights the axolotls one by one, then gives the turn to the player
    const schedulePlayback = (toPlay, rounds) => {
        const { onDelay, offDelay } = getTempoDelays(rounds, difficulty);
        let i = 0;
        const playNext = () => {
            if (i >= toPlay.length) {
                setIsShowingSequence(false);
                return;
            }
            setLitAxolotl(toPlay[i]);
            playAxolotlNote(toPlay[i]);
            setTimeout(() => {
                setLitAxolotl(null);
                i++;
                setTimeout(playNext, offDelay);
            }, onDelay);
        };
        setTimeout(playNext, START_DELAY);
    };

    const playSequence = (toPlay, rounds) => {
        setIsShowingSequence(true);
        setPlayerIndex(0);
        schedulePlayback(toPlay, rounds);
    };

    // The first sequence plays when the battle starts
    useEffect(() => {
        schedulePlayback(sequence, 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const restart = () => {
        const first = [random.pick(colors)];
        setSequence(first);
        setCompletedRounds(0);
        setIsActive(true);
        playSequence(first, 0);
    };

    const winRound = () => {
        playMatch();
        const rounds = completedRounds + 1;
        setCompletedRounds(rounds);
        // Damage grows with the rounds won
        setTimeout(() => onAnswer('WIN', Math.round(rounds * 1.5)), DAMAGE_DELAY);
        const next = nextSequence(sequence, colors, config.resetSequence || false);
        setSequence(next);
        setPlayerIndex(0);
        // Same tempo as the round just played
        setTimeout(() => playSequence(next, completedRounds), NEXT_ROUND_DELAY);
    };

    const handleAxolotlClick = (color) => {
        if (isShowingSequence || !isActive) return;
        playAxolotlNote(color);
        if (color !== sequence[playerIndex]) {
            playMismatch();
            setIsActive(false);
            return;
        }
        if (playerIndex === sequence.length - 1) winRound();
        else setPlayerIndex(playerIndex + 1);
    };

    return (
        <div className="w-full flex flex-col items-center gap-1">
            <div className="text-white text-lg font-bold py-1">
                {t('patterns.round', { params: { rounds: completedRounds } })}{' '}
                {isShowingSequence && <span className="text-yellow-400 animate-pulse">{t('patterns.watch')}</span>}
                {!isShowingSequence && isActive && <span className="text-green-400">{t('patterns.yourTurn')}</span>}
            </div>
            <div className="relative w-[240px] h-[240px]">
                {colors.map((color, index) => (
                    <div
                        key={color}
                        onClick={() => handleAxolotlClick(color)}
                        className={`absolute w-[80px] h-[80px] cursor-pointer transition-all duration-200 rounded-full p-1 ${litAxolotl === color ? 'scale-125 ring-4 ring-yellow-400 brightness-150 z-10' : 'hover:scale-110'} ${isShowingSequence ? 'pointer-events-none' : ''}`}
                        style={axolotlPosition(index, colors.length)}
                    >
                        <SafeImage
                            src={BASE_ASSETS.axolotls[color]}
                            alt={color}
                            className="w-full h-full object-contain drop-shadow-lg"
                        />
                        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-white bg-black/60 px-1 rounded">
                            {color}
                        </span>
                    </div>
                ))}
            </div>
            {!isActive && completedRounds > 0 && (
                <div className="flex flex-col items-center gap-3">
                    <div className="text-red-400 text-lg font-bold animate-pulse">
                        {t('patterns.gameOver', { params: { rounds: completedRounds } })}
                    </div>
                    <button
                        onClick={restart}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-xl font-bold py-3 px-6 rounded shadow-[0_4px_0_#1e40af] active:shadow-none active:translate-y-[4px] transition-all"
                    >
                        {t('patterns.retry')}
                    </button>
                </div>
            )}
        </div>
    );
};

export default PatternsGame;
