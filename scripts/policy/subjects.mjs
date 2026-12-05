import { readFileSync } from 'node:fs';

const conventional = /^(feat|fix|refactor|chore|docs|test|ci|build|perf|revert)\([a-z0-9]+(?:-[a-z0-9]+)*\): \S/;
const input = readFileSync(0, 'utf8');
const subjects = input ? input.replace(/\n$/, '').split('\n') : [];
for (const subject of subjects) {
    if (!conventional.test(subject)) {
        console.error('Expected a conventional commit subject with a lowercase scope.');
        process.exitCode = 1;
    }
}
