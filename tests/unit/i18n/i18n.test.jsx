import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { LANGUAGES, getLanguage, getReadingWords, getSpeechLanguage, setLanguage, translate, useT } from '@/i18n';
import LanguageMenu from '@/i18n/LanguageMenu';
import en from '@/i18n/en';
import fr, { readingWords as frWords } from '@/i18n/fr';
import { SKILL_DATA } from '@/data/gameData';
import { ACHIEVEMENTS, TIER_NAMES } from '@/data/achievements';
import { STORAGE_KEYS } from '@/infra/storage';
import { getReadingWord } from '@/domain/gameUtils';

describe('translations', () => {
    afterEach(() => act(() => setLanguage('en')));

    it('gives the text of the language, then English, then the fallback, then the key', () => {
        expect(translate('fr', 'reset.cancel')).toBe('Annuler');
        expect(translate('de', 'reset.cancel')).toBe('Cancel');
        expect(translate('fr', 'Unknown data text', { fallback: 'Unknown data text' })).toBe('Unknown data text');
        expect(translate('fr', 'no.such.key')).toBe('no.such.key');
    });

    it('fills the placeholders', () => {
        expect(translate('fr', 'patterns.gameOver', { params: { rounds: 3 } })).toBe('Perdu ! Manches : 3');
        expect(translate('en', 'menu.badgeTitle', { params: { title: 'Wood' } })).toBe('Wood - Level {level}');
    });

    it('translates every interface text into French', () => {
        expect(Object.keys(en).filter((key) => !(key in fr))).toEqual([]);
    });

    it('translates the texts of the skills, achievements and tiers into French', () => {
        const texts = [
            ...SKILL_DATA.flatMap((skill) => [skill.name, skill.fantasyName, skill.actionName, skill.taskDescription]),
            ...Object.values(ACHIEVEMENTS).flatMap((achievement) => [
                achievement.name,
                achievement.description,
                ...(achievement.tiers || []).map((tier) => tier.tierName),
            ]),
            ...TIER_NAMES,
        ];
        expect(texts.filter((text) => !(text in fr))).toEqual([]);
    });

    it('keeps the French reading words at the length of their list', () => {
        Object.entries(frWords.byLength).forEach(([length, words]) =>
            words.forEach((word) => expect(word).toHaveLength(Number(length))),
        );
        expect(getReadingWord(1, frWords)).toHaveLength(3);
        expect(frWords.funny).toContain(getReadingWord(7, frWords));
    });

    it('switches the language, its speech recognition and its reading words, and saves it', () => {
        expect(getSpeechLanguage()).toBe('en-US');
        act(() => setLanguage('fr'));
        expect(getLanguage()).toBe('fr');
        expect(getSpeechLanguage()).toBe('fr-FR');
        expect(getReadingWords()).toBe(frWords);
        expect(localStorage.getItem(STORAGE_KEYS.language)).toBe('fr');
    });

    it('ignores an unknown language', () => {
        act(() => setLanguage('xx'));
        expect(getLanguage()).toBe('en');
    });

    it('re-renders the components when the language changes', () => {
        const { result } = renderHook(() => useT());
        expect(result.current.t('reset.cancel')).toBe('Cancel');
        act(() => setLanguage('fr'));
        expect(result.current.t('reset.cancel')).toBe('Annuler');
        expect(result.current.tData('Reading')).toBe('Lecture');
        expect(result.current.tData('A text without translation')).toBe('A text without translation');
        expect(result.current.tData(undefined)).toBeUndefined();
    });

    it('lists the languages in the menu and switches on a click', () => {
        render(<LanguageMenu />);
        fireEvent.click(screen.getByRole('button', { name: 'Language' }));
        expect(screen.getAllByRole('listitem')).toHaveLength(LANGUAGES.length);
        fireEvent.click(screen.getByRole('button', { name: 'Français' }));
        expect(getLanguage()).toBe('fr');
        expect(screen.getByRole('button', { name: 'Langue' })).toBeTruthy();
        expect(screen.queryByRole('listitem')).toBeNull();
    });
});
