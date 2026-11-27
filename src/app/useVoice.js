import { useLayoutEffect, useRef, useState } from 'react';
import { isReadingAnswer, isReadingMiss } from '../games/reading/answer';
import { getSpeechLanguage } from '../i18n';

export const MIC_OFF_TEXT = 'Mic Off';
// Delay before listening again after the recognition stopped by itself, to avoid rapid restarts
export const RESTART_DELAY = 100;
// Errors a restart cannot fix, with the text shown: listening stops until the player taps the mic again
const BLOCKING_ERRORS = {
    'not-allowed': 'Mic permission denied',
    'service-not-allowed': 'Mic permission denied',
    'audio-capture': 'Mic not available',
};

const normalize = (transcript) => transcript.toUpperCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

/**
 * Speech recognition of the reading battle.
 * The recognition outlives the render that started it, so it reads the options through a ref.
 * @param {object} options
 * @param {() => object|null} options.getChallenge - Current challenge
 * @param {() => string|null} options.getBattle - Skill id of the current battle
 * @param {(skillId: string, isWrong?: 'WRONG') => void} options.onAnswer - Called with each word read
 */
export const useVoice = ({ getChallenge, getBattle, onAnswer }) => {
    const [isListening, setIsListening] = useState(false);
    const [spokenText, setSpokenText] = useState('');
    const recognitionRef = useRef(null);
    const options = useRef({ getChallenge, getBattle, onAnswer });
    useLayoutEffect(() => {
        options.current = { getChallenge, getBattle, onAnswer };
    });

    const stopListening = () => {
        const recognition = recognitionRef.current;
        // Cleared first: the end callback then knows the stop was asked for
        recognitionRef.current = null;
        if (recognition) {
            try {
                recognition.stop();
                console.log('[Speech Recognition] Stopped');
            } catch (error) {
                console.warn('[Speech Recognition] Error stopping:', error);
            }
        }
        setIsListening(false);
        setSpokenText(MIC_OFF_TEXT);
    };

    const startListening = (targetId) => {
        if (!window.webkitSpeechRecognition) {
            console.warn('[Speech Recognition] Web Speech API not available');
            return;
        }
        if (recognitionRef.current) {
            console.log('[Speech Recognition] Already initialized, skipping');
            return;
        }

        console.log('[Speech Recognition] Initializing for skill:', targetId);
        const recognition = new window.webkitSpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = getSpeechLanguage();
        recognition.continuous = true;

        recognition.onstart = () => {
            console.log('[Speech Recognition] Started listening');
            setIsListening(true);
            setSpokenText('Listening...');
        };

        // Stopped by itself (silence, network): listen again while the same battle goes on
        recognition.onend = () => {
            console.log('[Speech Recognition] Ended');
            // Stopped on purpose, blocked by an error or replaced: a newer recognition keeps its state
            if (recognitionRef.current !== recognition) return;
            recognitionRef.current = null;
            setIsListening(false);
            if (options.current.getBattle() !== targetId) {
                setSpokenText(MIC_OFF_TEXT);
                return;
            }
            setTimeout(() => {
                if (options.current.getBattle() !== targetId || recognitionRef.current) return;
                console.log('[Speech Recognition] Auto-restarting');
                startListening(targetId);
            }, RESTART_DELAY);
        };

        recognition.onerror = (event) => {
            console.error('[Speech Recognition] Error:', event.error);
            const message = BLOCKING_ERRORS[event.error];
            if (!message) return;
            // Forgotten before the end callback, so it does not restart
            if (recognitionRef.current === recognition) recognitionRef.current = null;
            setSpokenText(message);
            setIsListening(false);
        };

        recognition.onresult = (e) => {
            const spoken = normalize(e.results[e.results.length - 1][0].transcript);
            console.log('[Speech Recognition] Recognized text:', spoken);
            setSpokenText(spoken);
            const challenge = options.current.getChallenge();
            if (!challenge || challenge.type !== 'reading') return;
            if (isReadingAnswer(spoken, challenge.answer)) {
                options.current.onAnswer(targetId);
            } else if (isReadingMiss(spoken, challenge.answer)) {
                options.current.onAnswer(targetId, 'WRONG');
            }
        };

        try {
            recognition.start();
            console.log('[Speech Recognition] Start command issued');
        } catch (error) {
            console.error('[Speech Recognition] Failed to start:', error);
        }
    };

    // Mic button: stops a listening recognition, otherwise starts one
    const toggleListening = (targetId) => {
        if (!window.webkitSpeechRecognition) {
            console.warn('[Mic Toggle] Web Speech API not available');
            setSpokenText('Mic not available');
            return;
        }
        if (recognitionRef.current && isListening) stopListening();
        else startListening(targetId);
    };

    return { isListening, spokenText, setSpokenText, startListening, stopListening, toggleListening };
};
