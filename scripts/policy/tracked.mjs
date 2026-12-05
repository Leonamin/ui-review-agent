import { execFileSync, spawnSync } from 'node:child_process';

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const privatePath = /(?:^|\/)(?:runs\/|\.auth\/|auth\.json$|credentials\.json$|\.env(?:\..+)?$)|\.(?:pem|key)$/i;
for (const file of files) {
    if (privatePath.test(file) && !/(?:^|\/)\.env\.example$/.test(file)) {
        console.error('Private data path:', file);
        process.exitCode = 1;
    }
}

const credential = '-----BEGIN (RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,}|sk-(proj-)?[A-Za-z0-9_-]{32,}';
const result = spawnSync('git', ['grep', '--cached', '-I', '-l', '-z', '-E', '-e', credential], { encoding: 'utf8' });
if (result.status === 0) {
    for (const path of result.stdout.split('\0').filter(Boolean)) console.error('Possible private credential in', path);
    process.exitCode = 1;
} else if (result.status !== 1) {
    throw new Error('Unable to inspect indexed files for credentials.');
}
