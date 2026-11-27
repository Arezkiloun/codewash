import { useEffect, useState } from 'react';
import { loadTriviaQuestions } from '../../infra/trivia';

/**
 * Queue of trivia questions for one battle: loads a batch when the battle starts, and the next
 * batch when the last question is answered.
 * @returns {{ question: object|null, source: string|null, next: () => void }}
 */
export const useTriviaQuestions = (difficulty) => {
    const [questions, setQuestions] = useState([]);
    const [index, setIndex] = useState(0);
    const [source, setSource] = useState(null);
    const [batch, setBatch] = useState(0);

    useEffect(() => {
        let active = true;
        loadTriviaQuestions({ difficulty }).then((result) => {
            if (!active) return;
            setQuestions(result.questions);
            setSource(result.source);
            setIndex(0);
        });
        return () => {
            active = false;
        };
    }, [difficulty, batch]);

    const next = () => {
        if (index + 1 < questions.length) setIndex(index + 1);
        else {
            setQuestions([]);
            setBatch(batch + 1);
        }
    };

    return { question: questions[index] || null, source, next };
};
