import {setTimeout as wait} from 'node:timers/promises';
import {z} from 'zod';

const workspaceResponse = z.object({
    requests: z.array(z.object({
        requestId: z.string(),
        canRetry: z.boolean().optional(),
        attempts: z.array(z.object({
            status: z.string(),
            runStatus: z.string().optional(),
            reportId: z.string().regex(/^[a-f0-9]{64}$/).optional(),
        })),
    })),
});
const reportResponse = z.object({
    id: z.string(),
    status: z.string(),
    evaluation: z.object({status: z.string()}).optional(),
});

export async function observeWorkspaceRequest(
    read: (path: string) => Promise<unknown>,
    workspaceId: string,
    requestId: string,
    signal?: AbortSignal,
    sleep = (ms: number) => wait(ms, undefined, {signal}),
) {
    for (let index = 0; index < 5; index++) {
        if (index > 0) await sleep(5000);
        signal?.throwIfAborted();
        const detail = workspaceResponse.parse(await read('/api/review-workspaces/' + workspaceId));
        const request = detail.requests.find(entry => entry.requestId === requestId);
        const attempt = request?.attempts.at(-1);
        if (!request || !attempt) return {state: 'unknown'} as const;
        const canRetryAutomatically = request.canRetry === true && request.attempts.length === 1;
        switch (attempt.status) {
            case 'awaiting-start':
            case 'cancelled':
                return {state: attempt.status};
            case 'failed':
                return {state: attempt.status, canRetryAutomatically};
            case 'queued':
            case 'running':
                break;
            case 'completed': {
                if (!attempt.reportId) return {state: 'unknown'} as const;
                const report = reportResponse.parse(await read('/api/reports/' + attempt.reportId));
                if (report.id !== attempt.reportId) return {state: 'unknown'} as const;
                if (report.status === 'failed' || report.status === 'cancelled') return {state: report.status};
                if (report.status === 'partial' || attempt.runStatus === 'partial') {
                    return {
                        state: 'partial',
                        reportId: report.id,
                        canRetryAutomatically: canRetryAutomatically && report.status === 'partial'
                            && report.evaluation?.status === 'failed',
                    } as const;
                }
                if (report.status === 'completed') return {state: 'completed', reportId: report.id} as const;
                return {state: 'unknown'} as const;
            }
            default:
                return {state: 'unknown'} as const;
        }
    }
    return {state: 'pending'} as const;
}
