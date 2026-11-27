import React, { useState } from 'react';
import SafeImage from '../../ui/common/SafeImage';
import { DIFFICULTY_CONTENT } from '../../data/gameData';
import { playClick } from '../../infra/soundManager';
import { playMatch, playMismatch } from '../sounds';
import { createDeck } from './deck';

// Time both cards stay visible before they are compared, then before a wrong pair turns back (ms)
const REVEAL_DELAY = 300;
const MISMATCH_DELAY = 500;
const WIN_DELAY = 500;

// Memory battle: find every pair of friendly mobs. A new deck is dealt for each battle.
// The win is 'PERFECT' when no pair was missed (Perfectionist achievement).
const MemoryGame = ({ difficulty, themeData, onAnswer }) => {
    const config = DIFFICULTY_CONTENT.memory[difficulty] || DIFFICULTY_CONTENT.memory[1];
    const pairs = config.pairs || 3;
    const gridCols = config.gridCols || 4;
    const [cards] = useState(() => createDeck(pairs));
    const [flipped, setFlipped] = useState([]);
    const [matched, setMatched] = useState([]);
    const [isComparing, setIsComparing] = useState(false);
    const [isShaking, setIsShaking] = useState(false);
    const [hasMissed, setHasMissed] = useState(false);

    const compare = ([first, second]) => {
        if (cards[first].color === cards[second].color) {
            playMatch();
            const newMatched = [...matched, cards[first].color];
            setMatched(newMatched);
            setFlipped([]);
            setIsComparing(false);
            if (newMatched.length === pairs) setTimeout(() => onAnswer(hasMissed ? 'WIN' : 'PERFECT'), WIN_DELAY);
            return;
        }
        playMismatch();
        setHasMissed(true);
        setIsShaking(true);
        setTimeout(() => {
            setIsShaking(false);
            setFlipped([]);
            setIsComparing(false);
        }, MISMATCH_DELAY);
    };

    const handleCardClick = (index) => {
        if (isComparing || flipped.includes(index) || matched.includes(cards[index].color)) return;
        const newFlipped = [...flipped, index];
        setFlipped(newFlipped);
        playClick();
        if (newFlipped.length === 2) {
            setIsComparing(true);
            setTimeout(() => compare(newFlipped), REVEAL_DELAY);
        }
    };

    return (
        <div
            className="flex-1 grid gap-2 bg-black/20 p-2 rounded items-center"
            style={{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }}
        >
            {cards.map((card, index) => {
                if (matched.includes(card.color)) return <div key={card.id} className="w-full aspect-[2/3]"></div>;
                const isFlipped = flipped.includes(index);
                return (
                    <div
                        key={card.id}
                        onClick={() => handleCardClick(index)}
                        className={`w-full aspect-[2/3] cursor-pointer transition-all duration-300 perspective-1000 relative transform-style-3d ${isFlipped ? 'rotate-y-180' : ''} ${isShaking && isFlipped ? 'animate-shake-flipped border-red-500' : ''}`}
                    >
                        <div
                            className="absolute inset-0 backface-hidden w-full h-full"
                            style={{ backfaceVisibility: 'hidden' }}
                        >
                            <SafeImage
                                src={themeData.assets.cardBack}
                                className="w-full h-full object-cover rounded border border-stone-600"
                            />
                        </div>
                        <div
                            className="absolute inset-0 backface-hidden w-full h-full rotate-y-180 bg-slate-800 rounded border border-white/20 flex items-center justify-center"
                            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                        >
                            <SafeImage src={card.img} className="w-full h-full object-contain p-1" />
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default MemoryGame;
