import React from 'react';
import SafeImage from '../../ui/common/SafeImage';
import { ChallengeBox } from '../ChallengeBox';
import { slotClass, useTypedAnswer } from '../useTypedAnswer';

const lettersOnly = (value) => value.toUpperCase().replace(/\s/g, '');

// One box per letter, a gap per space; inputIndex is the letter's position without the spaces
const letterSlots = (answer) => {
    let inputIndex = 0;
    return answer.split('').map((char) => (char === ' ' ? { isSpace: true } : { inputIndex: inputIndex++ }));
};

// Writing battle: the item shown is spelled letter by letter, spaces are not typed
const WritingGame = ({ challenge, onAnswer }) => {
    const answer = challenge?.answer || '';
    const expected = lettersOnly(answer);
    const { input, isWrong, inputRef, handleChange } = useTypedAnswer({
        challenge,
        expected,
        clean: lettersOnly,
        onAnswer,
    });
    const isLong = expected.length > 6;

    return (
        <>
            <ChallengeBox>
                <div className="flex items-center justify-center gap-2">
                    {challenge?.images?.map((img, idx) => (
                        <React.Fragment key={idx}>
                            {idx > 0 && <span className="text-3xl text-yellow-400 font-bold">+</span>}
                            <SafeImage src={img} className="w-24 h-24 object-contain animate-bob" />
                        </React.Fragment>
                    ))}
                </div>
            </ChallengeBox>
            <div className="relative w-full flex justify-center">
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={handleChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    autoFocus
                    maxLength={expected.length}
                    disabled={isWrong}
                />
                <div className={`flex gap-1 flex-wrap justify-center ${isWrong ? 'animate-shake' : ''}`}>
                    {letterSlots(answer).map((slot, i) =>
                        slot.isSpace ? (
                            <div key={i} className={isLong ? 'w-7' : 'w-10'}></div>
                        ) : (
                            <div
                                key={i}
                                className={`${isLong ? 'w-7 h-9 text-lg' : 'w-10 h-12 text-2xl'} border-b-4 flex items-center justify-center font-mono font-bold text-white bg-black/20 rounded-t ${slotClass(isWrong, slot.inputIndex < input.length)}`}
                            >
                                {input[slot.inputIndex] || ''}
                            </div>
                        ),
                    )}
                </div>
            </div>
        </>
    );
};

export default WritingGame;
