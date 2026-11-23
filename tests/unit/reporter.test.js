import { describe, expect, it } from 'vitest';
import { formatCoverage, formatSummary, summarizeRun } from '../reporter';

const modules = [
    { file: 'tests/unit/domain/combat.test.js', duration: 20, states: ['passed', 'passed', 'skipped'] },
    {
        file: 'tests/characterization/App.combat.characterization.test.jsx',
        duration: 3900,
        states: ['passed', 'failed'],
    },
];

describe('test summary reporter', () => {
    it('counts tests by state and by kind', () => {
        expect(summarizeRun(modules)).toMatchObject({
            passed: 3,
            failed: 1,
            skipped: 1,
            files: 2,
            kinds: { unit: 3, characterization: 2 },
            successRate: 75,
            slowest: { file: 'tests/characterization/App.combat.characterization.test.jsx', duration: 3900 },
        });
    });

    it('reports 100 % when nothing ran', () => {
        expect(summarizeRun([])).toMatchObject({ successRate: 100, files: 0, slowest: null });
    });

    it('prints the success rate, kinds and slowest file', () => {
        const text = formatSummary(summarizeRun(modules));
        expect(text).toContain('Success rate   75 % (3/4 tests, 2 files)');
        expect(text).toContain('By kind        unit 3, characterization 2');
        expect(text).toContain('Failed         1, skipped 1');
        expect(text).toContain('Slowest file   tests/characterization/App.combat.characterization.test.jsx (3.9 s)');
    });

    it('prints the coverage totals', () => {
        expect(formatCoverage({ lines: 87.1, branches: 80, functions: 61.5 })).toBe(
            '  Coverage       lines 87.1 %, branches 80 %, functions 61.5 %',
        );
    });
});
