import React, { useRef, useState } from 'react';
import { ChallengeBox, ChallengeWord } from '../ChallengeBox';
import { playMismatch } from '../playMismatch';

// Time the wrong answer stays on screen before the input clears (ms)
const WRONG_ANSWER_DELAY = 500;

// Math battle: the result is typed digit by digit and checked once it has the answer's length
const MathGame = ({ challenge, onAnswer }) => {
    const [input, setInput] = useState('');
    const [isWrong, setIsWrong] = useState(false);
    const [shownChallenge, setShownChallenge] = useState(challenge);
    const inputRef = useRef(null);
    const answer = String(challenge?.answer);

    // A new challenge starts with an empty input
    if (challenge !== shownChallenge) {
        setShownChallenge(challenge);
        setInput('');
    }

    const handleChange = (e) => {
        const val = e.target.value.replace(/[^0-9-]/g, '');
        setInput(val);
        if (val === answer) {
            onAnswer(val);
            setInput('');
        } else if (val.length === answer.length) {
            setIsWrong(true);
            playMismatch();
            onAnswer('WRONG');
            setTimeout(() => {
                setIsWrong(false);
                setInput('');
                setTimeout(() => inputRef.current?.focus(), 10);
            }, WRONG_ANSWER_DELAY);
        }
    };

    return (
        <>
            <ChallengeBox>
                <ChallengeWord challenge={challenge} />
            </ChallengeBox>
            <div className="relative w-full flex justify-center">
                <input
                    ref={inputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={input}
                    onChange={handleChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    autoFocus
                    maxLength={answer.length}
                    disabled={isWrong}
                />
                <div className={`flex gap-2 ${isWrong ? 'animate-shake' : ''}`}>
                    {answer.split('').map((char, i) => (
                        <div
                            key={i}
                            className={`w-10 h-12 border-b-4 flex items-center justify-center text-2xl font-mono font-bold text-white bg-black/20 rounded-t ${isWrong ? 'border-red-500 bg-red-900/30' : i < input.length ? 'border-green-500' : 'border-gray-600'}`}
                        >
                            {input[i] || ''}
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
};

export default MathGame;
