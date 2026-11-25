import { useRef, useState } from 'react';
import { playMismatch } from './sounds';

// Time the wrong answer stays on screen before the input clears (ms)
const WRONG_ANSWER_DELAY = 500;

/**
 * Typed answer, checked once it has the expected length: right, or wrong (a heart lost).
 * @param {object} options
 * @param {object} options.challenge - Current challenge; a new one empties the input
 * @param {string} options.expected - Answer as the player must type it
 * @param {(value: string) => string} options.clean - Keeps the characters the player may type
 * @param {(answer: string) => void} options.onAnswer - Receives the answer, or 'WRONG'
 */
export const useTypedAnswer = ({ challenge, expected, clean, onAnswer }) => {
    const [input, setInput] = useState('');
    const [isWrong, setIsWrong] = useState(false);
    const [shownChallenge, setShownChallenge] = useState(challenge);
    const inputRef = useRef(null);

    if (challenge !== shownChallenge) {
        setShownChallenge(challenge);
        setInput('');
    }

    const handleChange = (e) => {
        const value = clean(e.target.value);
        setInput(value);
        if (value === expected) {
            onAnswer(value);
            setInput('');
        } else if (value.length === expected.length) {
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

    return { input, isWrong, inputRef, handleChange };
};

// Classes of one letter or digit box: red on a wrong answer, green once typed
export const slotClass = (isWrong, isTyped) =>
    isWrong ? 'border-red-500 bg-red-900/30' : isTyped ? 'border-green-500' : 'border-gray-600';
