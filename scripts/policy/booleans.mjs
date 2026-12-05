import ts from 'typescript';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const baselineFile = new URL('./boolean-baseline.json', import.meta.url);
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'src', 'tests', 'viewer'], { encoding: 'utf8' })
    .split('\0').filter(path => /\.tsx?$/.test(path));
const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.NodeNext, jsx: ts.JsxEmit.ReactJSX,
    strict: true, skipLibCheck: true,
});
const checker = program.getTypeChecker();
const violations = {};
for (const file of files) {
    const source = program.getSourceFile(file);
    if (source) ts.forEachChild(source, visit);
}

function visit(node) {
    if ((ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isPropertyDeclaration(node)
        || ts.isPropertySignature(node) || ts.isGetAccessor(node)) && ts.isIdentifier(node.name)
        && !/^(?:is|has|can|should|needs)(?:[A-Z0-9_]|$)/.test(node.name.text)) {
        const type = checker.getNonNullableType(checker.getTypeAtLocation(node.name));
        if (type.flags & ts.TypeFlags.BooleanLike) {
            const key = relative(process.cwd(), node.getSourceFile().fileName) + ' ' + node.name.text;
            violations[key] = (violations[key] ?? 0) + 1;
        }
    }
    ts.forEachChild(node, visit);
}

if (process.argv.includes('--inventory')) {
    console.log(JSON.stringify(violations, null, 2));
} else {
    const baseline = JSON.parse(readFileSync(baselineFile));
    for (const [key, count] of Object.entries(violations)) {
        if (count > (baseline[key] ?? 0)) {
            console.error('Boolean declaration needs a prefix:', key);
            process.exitCode = 1;
        }
    }
}
