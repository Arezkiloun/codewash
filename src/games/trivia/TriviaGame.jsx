import React, { useState } from 'react';
import { ChallengeBox } from '../ChallengeBox';
import { playMismatch } from '../sounds';
import { useTriviaQuestions } from './useTriviaQuestions';
import { useT } from '../../i18n';

// Time the chosen answer stays green or red before the next question (ms)
const FEEDBACK_DELAY = 700;

const answerClass = (answer, picked, correct) => {
    if (picked === null) return 'border-gray-600 hover:bg-white/10';
    if (answer === correct) return 'border-green-500 bg-green-900/40';
    return answer === picked ? 'border-red-500 bg-red-900/40 animate-shake' : 'border-gray-700 opacity-60';
};

// Trivia battle: pick the right answer among four. Questions come from Open Trivia DB, or offline.
const TriviaGame = ({ difficulty, onAnswer }) => {
    const { t } = useT();
    const { question, source, next } = useTriviaQuestions(difficulty);
    const [picked, setPicked] = useState(null);

    if (!question) {
        return (
            <ChallengeBox>
                <span className="text-gray-300 text-xl animate-pulse">{t('trivia.loading')}</span>
            </ChallengeBox>
        );
    }

    const pick = (answer) => {
        if (picked !== null) return;
        setPicked(answer);
        if (answer === question.correct) onAnswer('WIN');
        else {
            playMismatch();
            onAnswer('WRONG');
        }
        setTimeout(() => {
            setPicked(null);
            next();
        }, FEEDBACK_DELAY);
    };

    return (
        <>
            <ChallengeBox>
                <span className="text-white font-bold text-center px-2 leading-tight text-lg">{question.question}</span>
                {source === 'offline' && (
                    <span className="absolute bottom-1 text-xs text-gray-400">{t('trivia.offline')}</span>
                )}
            </ChallengeBox>
            <div className="grid grid-cols-2 gap-2 w-full">
                {question.answers.map((answer) => (
                    <button
                        key={answer}
                        onClick={() => pick(answer)}
                        disabled={picked !== null}
                        className={`p-2 rounded border-2 text-white font-bold text-sm transition-colors ${answerClass(answer, picked, question.correct)}`}
                    >
                        {answer}
                    </button>
                ))}
            </div>
        </>
    );
};

export default TriviaGame;
