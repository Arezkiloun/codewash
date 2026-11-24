import React, { useEffect, useState } from 'react';
import { Mic } from 'lucide-react';
import { ChallengeBox, ChallengeWord } from '../ChallengeBox';
import { isReadingMiss } from './answer';

// Time the box stays red after a word read wrong (ms)
const WRONG_ANSWER_DELAY = 500;

// Status texts of the voice, not words read by the player
const VOICE_STATUS = ['Listening...', 'Mic Off'];

// A word heard during the battle that is not the one to read
const heardWrongWord = ({ spokenText, isBattling, answer }) =>
    Boolean(
        isBattling && spokenText && !VOICE_STATUS.includes(spokenText) && answer && isReadingMiss(spokenText, answer),
    );

const MicButton = ({ isListening, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full text-center p-2 rounded border-2 transition-colors flex items-center justify-center gap-2 ${isListening ? 'border-red-500 bg-red-900/20' : 'border-gray-600 hover:bg-white/10'}`}
    >
        {isListening ? (
            <Mic className="inline animate-pulse text-red-500" />
        ) : (
            <>
                <Mic className="inline text-gray-500" />
                <span className="text-xs uppercase font-bold text-stone-400">Tap to Speak</span>
            </>
        )}
    </button>
);

// Reading battle: the word is read aloud, the speech recognition sends the answers
const ReadingGame = ({ challenge, isBattling, isListening, spokenText, onMicClick, onAnswer }) => {
    const [isWrong, setIsWrong] = useState(false);
    const [shownText, setShownText] = useState(spokenText);

    // Shows a word read wrong; the answer itself is sent by the speech recognition
    if (spokenText !== shownText) {
        setShownText(spokenText);
        if (heardWrongWord({ spokenText, isBattling, answer: challenge?.answer })) setIsWrong(true);
    }

    useEffect(() => {
        if (!isWrong) return undefined;
        const timer = setTimeout(() => setIsWrong(false), WRONG_ANSWER_DELAY);
        return () => clearTimeout(timer);
    }, [isWrong]);

    return (
        <>
            <ChallengeBox isWrong={isWrong}>
                <ChallengeWord challenge={challenge} />
                <div className={`absolute bottom-1 text-xs ${isWrong ? 'text-red-400' : 'text-gray-400'}`}>
                    {spokenText || (isListening ? 'Listening...' : 'Mic Off')}
                </div>
            </ChallengeBox>
            <MicButton isListening={isListening} onClick={onMicClick} />
            <button
                onClick={() => onAnswer(challenge?.answer)}
                className="mt-auto text-xs text-gray-500 underline hover:text-white self-center"
            >
                Skip / Manual Success
            </button>
        </>
    );
};

export default ReadingGame;
