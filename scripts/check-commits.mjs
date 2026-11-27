// Checks that every commit of a pull request follows Conventional Commits (#48). Merge commits are skipped.
// Usage: node scripts/check-commits.mjs <base ref>, for example origin/main
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const CONVENTIONAL = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([\w./-]+\))?!?: \S/;

export const invalidSubjects = (subjects) => subjects.filter((subject) => !CONVENTIONAL.test(subject));

const main = (base) => {
    if (!base) {
        console.error('Usage: node scripts/check-commits.mjs <base ref>');
        return 2;
    }
    const log = execFileSync('git', ['log', '--no-merges', '--format=%s', `${base}..HEAD`], { encoding: 'utf8' });
    const invalid = invalidSubjects(log.split('\n').filter(Boolean));
    if (invalid.length === 0) {
        console.log('Every commit follows Conventional Commits.');
        return 0;
    }
    console.error('These commits do not follow Conventional Commits, `type(scope): short sentence` (CONTRIBUTING.md):');
    invalid.forEach((subject) => console.error(`- ${subject}`));
    return 1;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv[2]);
