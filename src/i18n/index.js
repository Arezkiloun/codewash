// Language of the game. One file per language in this folder; adding a language means adding
// its file and one line to LANGUAGES. A key missing from a language falls back to English.
import { useSyncExternalStore } from 'react';
import { storage, STORAGE_KEYS } from '../infra/storage';
import en, { readingWords as enReadingWords } from './en';
import fr, { readingWords as frReadingWords } from './fr';

export const LANGUAGES = [
    { code: 'en', name: 'English', speech: 'en-US', dictionary: en, readingWords: enReadingWords },
    { code: 'fr', name: 'Français', speech: 'fr-FR', dictionary: fr, readingWords: frReadingWords },
];

const DEFAULT_LANGUAGE = 'en';
const byCode = (code) => LANGUAGES.find((language) => language.code === code);

let current = byCode(storage.get(STORAGE_KEYS.language)) ? storage.get(STORAGE_KEYS.language) : DEFAULT_LANGUAGE;
const listeners = new Set();

export const getLanguage = () => current;

// Language of the speech recognition and words of the reading game
export const getSpeechLanguage = () => byCode(current).speech;
export const getReadingWords = () => byCode(current).readingWords;

export const setLanguage = (code) => {
    if (!byCode(code) || code === current) return;
    current = code;
    storage.set(STORAGE_KEYS.language, code);
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/**
 * Text of a key in a language. `{name}` placeholders take the values of `params`.
 * @param {string} key
 * @param {object} [options]
 * @param {string} [options.fallback] - Text when no language has the key (data texts default to English)
 * @param {object} [options.params]
 */
export const translate = (code, key, { fallback, params } = {}) => {
    const text = byCode(code)?.dictionary[key] ?? en[key] ?? fallback ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match) : text;
};

// Current language and its `t`, re-rendering the component when the language changes
export const useT = () => {
    const language = useSyncExternalStore(subscribe, getLanguage);
    const t = (key, options) => translate(language, key, options);
    // Texts of the game data are written in English: the English text is its own key
    const tData = (text) => (text ? translate(language, text, { fallback: text }) : text);
    return { t, tData, language, setLanguage };
};
