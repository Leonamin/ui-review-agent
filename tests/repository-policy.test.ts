import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

function policy(script: string, cwd: string, input = '') {
    const path = fileURLToPath(new URL('../scripts/policy/' + script + '.mjs', import.meta.url));
    return spawnSync(process.execPath, [path], {cwd, input, encoding: 'utf8'});
}

test('every proposed commit subject has a type, scope and summary', () => {
    assert.equal(policy('subjects', '.', 'fix(viewer): preserve the selected report\n').status, 0);
    for (const subject of ['update report', 'fix: update report', 'fix(Viewer): update report', '']) {
        assert.equal(policy('subjects', '.', 'test(ci): check policy\n' + subject + '\n').status, 1);
    }
});

test('policy checks inferred optional booleans and forcibly tracked private data', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fixture-policy-'));
    try {
        execFileSync('git', ['init', '-q'], {cwd: dir});
        await mkdir(join(dir, 'src'));
        const path = join(dir, 'src', 'sample.ts');
        await writeFile(path, 'export interface Options { loading?: boolean }\nexport const ready = true;');
        const invalid = policy('booleans', dir);
        assert.equal(invalid.status, 1);
        assert.match(invalid.stderr, /sample.ts loading/);
        assert.match(invalid.stderr, /sample.ts ready/);
        await writeFile(path, 'export interface Options { isLoading?: boolean }\nexport const isReady = true;');
        assert.equal(policy('booleans', dir).status, 0);
        execFileSync('git', ['add', 'src'], {cwd: dir});
        assert.equal(policy('tracked', dir).status, 0);
        await writeFile(path, 'ghp_' + 'x'.repeat(36));
        execFileSync('git', ['add', 'src'], {cwd: dir});
        // The index is what a commit publishes, even after the working copy changes.
        await writeFile(path, 'export const isReady = true;');
        const credential = policy('tracked', dir);
        assert.equal(credential.status, 1);
        assert.doesNotMatch(credential.stderr, /x{36}/);
        execFileSync('git', ['add', 'src'], {cwd: dir});
        await writeFile(join(dir, 'auth.json'), '{}');
        execFileSync('git', ['add', '-f', 'auth.json'], {cwd: dir});
        assert.equal(policy('tracked', dir).status, 1);
    } finally {
        await rm(dir, {recursive: true, force: true});
    }
});
