import React from 'react';
import { ChallengeBox, ChallengeWord } from '../ChallengeBox';
import { slotClass, useTypedAnswer } from '../useTypedAnswer';

const digitsOnly = (value) => value.replace(/[^0-9-]/g, '');

// Math battle: the result is typed digit by digit and checked once it has the answer's length
const MathGame = ({ challenge, onAnswer }) => {
    const expected = String(challenge?.answer);
    const { input, isWrong, inputRef, handleChange } = useTypedAnswer({
        challenge,
        expected,
        clean: digitsOnly,
        onAnswer,
    });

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
                    maxLength={expected.length}
                    disabled={isWrong}
                />
                <div className={`flex gap-2 ${isWrong ? 'animate-shake' : ''}`}>
                    {expected.split('').map((char, i) => (
                        <div
                            key={i}
                            className={`w-10 h-12 border-b-4 flex items-center justify-center text-2xl font-mono font-bold text-white bg-black/20 rounded-t ${slotClass(isWrong, i < input.length)}`}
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
