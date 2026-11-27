import { describe, expect, it } from 'vitest';
import { invalidSubjects } from '../../../scripts/check-commits.mjs';

describe('check-commits', () => {
    it('accepts Conventional Commits, with or without a scope', () => {
        const subjects = [
            'feat(trivia): load questions from Open Trivia DB',
            'fix: never ask a subtraction below zero',
            'refactor(P-02)!: move sound state into createSoundManager',
            'docs(a11y): name the buttons',
            "fix(logger): ajoute un tampon d'erreurs borné",
        ];
        expect(invalidSubjects(subjects)).toEqual([]);
    });

    it('lists the commits that do not follow them', () => {
        const subjects = ['Add characterization tests', 'feat:missing space', 'wip(app): stuff', 'feat(): empty scope'];
        expect(invalidSubjects(subjects)).toEqual(subjects);
    });
});
