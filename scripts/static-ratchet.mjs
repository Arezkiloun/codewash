// Compare les mesures d'analyse statique aux seuils de static-analysis.json.
// Un seuil ne se relève jamais : il ne peut que baisser.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const limits = JSON.parse(readFileSync('static-analysis.json', 'utf8'));
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout;

const measured = {};

// Duplication dans le code source, tests exclus
run('npx', ['--yes', 'jscpd@4', 'src', '--ignore', '**/*.test.*', '--reporters', 'json', '--output', '.jscpd']);
measured.duplication = JSON.parse(readFileSync('.jscpd/jscpd-report.json', 'utf8')).statistics.total.percentage;

// Fonctions trop complexes (seuil 10)
const eslint = JSON.parse(run('npx', ['eslint', 'src', '-f', 'json', '--rule', '{"complexity":["error",10]}']));
measured.complexity = eslint.flatMap((f) => f.messages).filter((m) => m.ruleId === 'complexity').length;

// Vulnérabilités npm
measured.vulnerabilities = JSON.parse(run('npm', ['audit', '--json'])).metadata.vulnerabilities.total;

let failed = false;
for (const [name, value] of Object.entries(measured)) {
    const ok = value <= limits[name];
    if (!ok) failed = true;
    console.log(`${ok ? 'OK ' : 'KO '} ${name} : ${value} (max ${limits[name]})`);
}
process.exit(failed ? 1 : 0);
