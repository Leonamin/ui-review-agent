import assert from 'node:assert/strict';
import test from 'node:test';
import {observeWorkspaceRequest} from '../src/observe-workspace-request.js';

const reportId = 'a'.repeat(64);
const workspacePath = '/api/review-workspaces/w';
const reportPath = '/api/reports/' + reportId;
const complete = {status: 'completed', reportId};
function detail(...attempts: unknown[]) {
    return {requests: [{requestId: 'other', attempts: [complete]}, {requestId: 'wanted', attempts}]};
}

test('observe reads only the accepted request and latest attempt, stopping at five polls', async () => {
    const calls: (string | number)[] = [];
    const read = async (path: string) => {
        calls.push(path);
        return detail(complete, {status: 'running'});
    };
    const result = await observeWorkspaceRequest(read, 'w', 'wanted', undefined, async ms => { calls.push(ms); });
    assert.deepEqual(result, {state: 'pending'});
    assert.deepEqual(calls, [workspacePath, 5000, workspacePath, 5000, workspacePath, 5000, workspacePath, 5000, workspacePath]);
});

test('login, cancellation and failure return without waiting or reading a stale report', async () => {
    for (const status of ['awaiting-start', 'cancelled', 'failed']) {
        const result = await observeWorkspaceRequest(async path => {
            assert.equal(path, workspacePath);
            return detail(complete, {status});
        }, 'w', 'wanted', undefined, async () => assert.fail('unexpected sleep'));
        assert.deepEqual(result, status === 'failed' ? {state: status, canRetryAutomatically: false} : {state: status});
    }
});

test('observe requires the matching saved report and preserves partial coverage', async () => {
    for (const status of ['partial', 'completed']) {
        const result = await observeWorkspaceRequest(async path => {
            if (path === workspacePath) return detail(complete);
            assert.equal(path, reportPath);
            return {id: reportId, status};
        }, 'w', 'wanted');
        assert.deepEqual(result, status === 'partial' ? {state: status, reportId, canRetryAutomatically: false} : {state: status, reportId});
    }
    const mismatch = await observeWorkspaceRequest(async path => path === workspacePath
        ? detail(complete) : {id: 'b'.repeat(64), status: 'completed'}, 'w', 'wanted');
    assert.deepEqual(mismatch, {state: 'unknown'});
    const missing = await observeWorkspaceRequest(async () => detail(complete), 'w', 'absent');
    assert.deepEqual(missing, {state: 'unknown'});
    await assert.rejects(observeWorkspaceRequest(async path => {
        if (path === workspacePath) return detail(complete);
        throw Error('report unavailable');
    }, 'w', 'wanted'), /report unavailable/);
});

test('automatic retry requires server authorization and the original attempt', async () => {
    for (const [count, canRetry, expected] of [[1, true, true], [1, false, false], [2, true, false]] as const) {
        const result = await observeWorkspaceRequest(async () => ({
            requests: [{requestId: 'wanted', canRetry, attempts: Array.from({length: count}, () => ({status: 'failed'}))}],
        }), 'w', 'wanted');
        assert.deepEqual(result, {state: 'failed', canRetryAutomatically: expected});
    }
});

test('a partial result only permits one retry for its own failed AI evaluation', async () => {
    for (const evaluationStatus of ['failed', 'completed', 'partial']) {
        const result = await observeWorkspaceRequest(async path => path === workspacePath
            ? {requests: [{requestId: 'wanted', canRetry: true, attempts: [{...complete, runStatus: 'partial'}]}]}
            : {id: reportId, status: 'partial', evaluation: {status: evaluationStatus}}, 'w', 'wanted');
        assert.deepEqual(result, {state: 'partial', reportId, canRetryAutomatically: evaluationStatus === 'failed'});
    }
});
