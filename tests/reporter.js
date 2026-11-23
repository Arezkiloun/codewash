// Prints a short summary after the default Vitest output: success rate, test counts and coverage.

import { relative } from 'node:path';

const percent = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 100);

// Counts tests by state and by kind (folder under tests/), and finds the slowest file
export const summarizeRun = (modules) => {
    const counts = { passed: 0, failed: 0, skipped: 0 };
    const kinds = {};
    let slowest = null;
    for (const { file, duration, states } of modules) {
        const kind = file.match(/tests\/([^/]+)\//)?.[1] ?? 'other';
        for (const state of states) {
            counts[state] += 1;
            kinds[kind] = (kinds[kind] || 0) + 1;
        }
        if (!slowest || duration > slowest.duration) slowest = { file, duration };
    }
    const run = counts.passed + counts.failed;
    return { ...counts, files: modules.length, kinds, slowest, successRate: percent(counts.passed, run) };
};

export const formatSummary = (summary) => {
    const kinds = Object.entries(summary.kinds)
        .map(([kind, count]) => `${kind} ${count}`)
        .join(', ');
    const total = summary.passed + summary.failed;
    const lines = [
        '',
        'Test summary',
        `  Success rate   ${summary.successRate} % (${summary.passed}/${total} tests, ${summary.files} files)`,
        `  By kind        ${kinds}`,
        `  Failed         ${summary.failed}, skipped ${summary.skipped}`,
    ];
    if (summary.slowest) {
        const seconds = (summary.slowest.duration / 1000).toFixed(1);
        lines.push(`  Slowest file   ${summary.slowest.file} (${seconds} s)`);
    }
    return lines.join('\n');
};

export const formatCoverage = (totals) =>
    `  Coverage       lines ${totals.lines} %, branches ${totals.branches} %, functions ${totals.functions} %`;

const STATES = { passed: 'passed', failed: 'failed', skipped: 'skipped', pending: 'skipped' };

export default class SummaryReporter {
    onInit(vitest) {
        this.vitest = vitest;
    }

    onTestRunEnd(testModules) {
        const modules = testModules.map((module) => ({
            file: relative(this.vitest.config.root, module.moduleId),
            duration: module.diagnostic().duration,
            states: [...module.children.allTests()].map((test) => STATES[test.result().state] ?? 'skipped'),
        }));
        this.vitest.logger.log(formatSummary(summarizeRun(modules)));
    }

    onCoverage(coverage) {
        const summary = coverage?.getCoverageSummary?.();
        if (!summary) return;
        this.vitest.logger.log(
            formatCoverage({
                lines: summary.lines.pct,
                branches: summary.branches.pct,
                functions: summary.functions.pct,
            }),
        );
    }
}
