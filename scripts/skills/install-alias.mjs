import {mkdir, readFile, realpath, rmdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function installReviewAlias(target) {
    const pkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
    await mkdir(target, {recursive: true});
    const dir = join(await realpath(target), 'ui-review');
    try {
        await mkdir(dir);
    } catch (error) {
        if (error.code === 'EEXIST') throw new Error('Destination already exists: ' + dir);
        throw error;
    }
    try {
        const manifest = ['---', 'name: ui-review', 'description: ' + JSON.stringify(pkg.description + ' (ui-review MCP)'), '---', ''];
        await writeFile(join(dir, 'SKILL.md'), manifest.join('\n'), {flag: 'wx'});
    } catch (error) {
        await rmdir(dir).catch(() => {});
        throw error;
    }
    return dir;
}
