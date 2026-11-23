// Code metrics of a CodeWash checkout: size, cyclomatic complexity, coverage and assets.
// Duplication and the dependency graph come from scripts/metrics.sh (jscpd, madge).
// Usage: npm run metrics [-- <checkout dir>]. Writes reports/metrics.json and reports/metrics.md.
// Baseline, formatted like the current code so line counts compare:
//   git worktree add ../codewash-baseline baseline && npx prettier --config .prettierrc.json --write ../codewash-baseline/src
//   npm run metrics -- ../codewash-baseline

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';
import { ESLint } from 'eslint';

const target = resolve(process.argv[2] || '.');
const reportsDir = resolve('reports');

const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
    });

const isSource = (path) =>
    /\.(js|jsx)$/.test(path) && !/\.test\.(js|jsx)$/.test(path) && !path.includes('__snapshots__');

const sources = walk(join(target, 'src'))
    .filter(isSource)
    .filter((path) => !relative(target, path).startsWith(join('src', 'test')));
const rel = (path) => relative(target, path);

// Size: physical lines per file
const countLines = (text) => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
const files = sources.map((path) => ({ file: rel(path), lines: countLines(readFileSync(path, 'utf8')) }));
const totalLines = files.reduce((sum, f) => sum + f.lines, 0);

// Complexity: ESLint `complexity` rule at threshold 1 reports the complexity of every function
const eslint = new ESLint({
    cwd: target,
    overrideConfigFile: true,
    overrideConfig: {
        files: ['**/*.{js,jsx}'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        rules: { complexity: ['warn', 1] },
    },
});
const functions = (await eslint.lintFiles(sources)).flatMap((result) =>
    result.messages
        .filter((m) => m.ruleId === 'complexity')
        .map((m) => ({
            file: rel(result.filePath),
            line: m.line,
            name: m.message.split(' has a complexity')[0],
            complexity: Number(m.message.match(/complexity of (\d+)/)[1]),
        })),
);
const complexities = functions.map((f) => f.complexity);
const complexity = {
    functions: functions.length,
    sum: complexities.reduce((a, b) => a + b, 0),
    max: Math.max(...complexities),
    over10: complexities.filter((c) => c > 10).length,
    top: [...functions].sort((a, b) => b.complexity - a.complexity).slice(0, 10),
};
files.forEach((f) => {
    const own = functions.filter((fn) => fn.file === f.file).map((fn) => fn.complexity);
    f.complexitySum = own.reduce((a, b) => a + b, 0);
    f.complexityMax = own.length ? Math.max(...own) : 0;
});

// Coverage: summary written by `npm run coverage`, absent when the checkout has no tests
const summaryPath = join(target, 'coverage', 'coverage-summary.json');
const coverage = existsSync(summaryPath)
    ? JSON.parse(readFileSync(summaryPath, 'utf8')).total.lines.pct
    : existsSync(join(target, 'vite.config.js')) &&
        readFileSync(join(target, 'vite.config.js'), 'utf8').includes('test:')
      ? null
      : 0;

// Assets shipped with the game
const assets = walk(join(target, 'public'));
const bytes = (list) => list.reduce((sum, path) => sum + statSync(path).size, 0);
const wav = assets.filter((path) => path.endsWith('.wav'));
const mb = (n) => Number((n / 1024 / 1024).toFixed(1));
const assetStats = { files: assets.length, totalMB: mb(bytes(assets)), wavFiles: wav.length, wavMB: mb(bytes(wav)) };

const metrics = {
    target,
    size: {
        files: files.length,
        lines: totalLines,
        largest: [...files].sort((a, b) => b.lines - a.lines).slice(0, 10),
    },
    complexity,
    coverageLinesPct: coverage,
    assets: assetStats,
};

const md = [
    `# Metrics of ${target}`,
    '',
    '| Metric | Value |',
    '| --- | --- |',
    `| Source files (src, without tests) | ${files.length} |`,
    `| Source lines | ${totalLines} |`,
    `| Functions | ${complexity.functions} |`,
    `| Sum of cyclomatic complexity | ${complexity.sum} |`,
    `| Most complex function | ${complexity.max} |`,
    `| Functions over 10 | ${complexity.over10} |`,
    `| Line coverage | ${coverage === null ? 'run npm run coverage first' : `${coverage}%`} |`,
    `| Assets | ${assetStats.files} files, ${assetStats.totalMB} MB (${assetStats.wavFiles} WAV, ${assetStats.wavMB} MB) |`,
    '',
    '## Largest files',
    '',
    ...metrics.size.largest.map(
        (f) => `- ${f.file}: ${f.lines} lines, complexity sum ${f.complexitySum}, max ${f.complexityMax}`,
    ),
    '',
    '## Most complex functions',
    '',
    ...complexity.top.map((f) => `- ${f.complexity}: ${f.name} (${f.file}:${f.line})`),
    '',
].join('\n');

mkdirSync(reportsDir, { recursive: true });
writeFileSync(join(reportsDir, 'metrics.json'), `${JSON.stringify(metrics, null, 2)}\n`);
writeFileSync(join(reportsDir, 'metrics.md'), md);
console.log(md);
