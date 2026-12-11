import type { GanttCommand, GanttModel, GanttModelInput, GanttStore, GanttTransaction } from '@openng/optimus-ui/types/gantt';
import { describe, expect, it } from 'vitest';
import { captureGanttClipboard, CAPTURE_PASTE_COLUMNS, previewGanttPaste } from './clipboard';
import { fixtureModel, snapshotOf } from './io-fixture';
import { createGanttModel } from './model';

type Rec = Record<string, unknown>;

/** A store stand-in that applies `put` and `set-task-date` commands to a copy and validates the result through the model factory. */
function fakeStore(model: GanttModel) {
    const log: { cancelled: number; committed: number; transaction?: GanttTransaction; result?: GanttModel } = { cancelled: 0, committed: 0 };
    const store = {
        getSnapshot: () => snapshotOf(model),
        getVersionContext: () => ({ documentId: model.id, editRevision: model.editRevision, editVersion: 1 as const, settingsRevision: model.settingsRevision }),
        preview: async (transaction: GanttTransaction) => {
            log.transaction = transaction;
            const next: Rec = JSON.parse(JSON.stringify(model));
            for (const command of transaction.commands as readonly GanttCommand[]) {
                if (command.kind === 'put') {
                    const list = next[command.collection] as Rec[];
                    const record = command.record as unknown as Rec;
                    const at = list.findIndex((item) => item['id'] === record['id'] && item['projectId'] === record['projectId']);
                    if (at >= 0) list[at] = record;
                    else list.push(record);
                } else if (command.kind === 'set-task-date') {
                    const task = (next['tasks'] as Rec[]).find((t) => t['id'] === command.task.taskId)!;
                    task[command.edge] = command.at;
                    if (command.intent === 'manual') task['mode'] = 'manual';
                }
            }
            const built = createGanttModel(next as unknown as GanttModelInput);
            if (!built.ok) return { ok: false as const, reason: 'invalid' as const, diagnostics: built.diagnostics };
            log.result = built.value;
            return {
                ok: true as const,
                diagnostics: [],
                value: {
                    cancel: () => void log.cancelled++,
                    commit: async () => {
                        log.committed++;
                        return { context: store.getVersionContext(), diagnostics: [], status: 'committed' as const, transactionId: transaction.id };
                    },
                    getProposal: () => ({ candidate: built.value }) as never
                }
            };
        }
    } as unknown as GanttStore;
    return { store, log };
}

describe('captureGanttClipboard', () => {
    const model = fixtureModel();
    const snapshot = snapshotOf(model);

    it('captures a task with its subtree in authored order, as a native fragment and TSV', () => {
        const result = captureGanttClipboard(snapshot, [{ projectId: 'delivery', taskId: 'phase' }]);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.native.version).toBe(1);
        expect(result.value.native.model.tasks.map((t) => t.id)).toEqual(['phase', 'child']);
        expect(result.value.native.selection).toEqual([{ projectId: 'delivery', taskId: 'phase' }]);
        const lines = result.value.tsv.split('\n');
        expect(lines).toHaveLength(2);
        expect(lines[0]!.startsWith('"\'=Phase, ""one"""')).toBe(true);
        expect(lines[1]!.split('\t')[0]).toBe('Child task');
        expect(lines[1]!.split('\t')[3]).toBe('16');
    });

    it('keeps the dependencies and assignments that touch the selection, and is detached from the live model', () => {
        const result = captureGanttClipboard(snapshot, [{ projectId: 'delivery', taskId: 'build' }]);
        expect(result.ok && result.value.native.model.dependencies.map((d) => d.id)).toEqual(['build-inspect']);
        expect(result.ok && result.value.native.model.assignments.map((a) => a.id)).toEqual(['build-crew']);
        expect(result.ok && result.value.native.model.resources.map((r) => r.id)).toEqual(['crew']);
        expect(result.ok && result.value.native.model.calendars.map((c) => c.id)).toEqual(['standard']);
        expect(result.ok && result.value.native.model).not.toBe(model);
        expect(result.ok && result.value.tsv.split('\t')[5]).toBe('25%');
    });

    it('selecting a parent and its child keeps one subtree; failures carry diagnostics', () => {
        const both = captureGanttClipboard(snapshot, [
            { projectId: 'delivery', taskId: 'phase' },
            { projectId: 'delivery', taskId: 'child' }
        ]);
        expect(both.ok && both.value.native.selection).toHaveLength(1);
        const missing = captureGanttClipboard(snapshot, [{ projectId: 'delivery', taskId: 'nope' }]);
        expect(!missing.ok && missing.diagnostics[0]!.code).toBe('task-not-found');
        const empty = captureGanttClipboard(snapshot, []);
        expect(!empty.ok && empty.diagnostics[0]!.code).toBe('clipboard-empty-selection');
    });
});

describe('previewGanttPaste', () => {
    it('pastes a native subtree under a new parent with fresh ids and an identity map', async () => {
        const model = fixtureModel();
        const { store, log } = fakeStore(model);
        const captured = captureGanttClipboard(snapshotOf(model), [{ projectId: 'delivery', taskId: 'phase' }]);
        if (!captured.ok) throw new Error('capture');
        const result = await previewGanttPaste(store, captured.value.native, { projectId: 'delivery', parentId: null });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.idMap.tasks).toEqual([
            { from: { projectId: 'delivery', taskId: 'phase' }, to: { projectId: 'delivery', taskId: 'phase-copy' } },
            { from: { projectId: 'delivery', taskId: 'child' }, to: { projectId: 'delivery', taskId: 'child-copy' } }
        ]);
        const pasted = log.result!.tasks.filter((t) => t.id.endsWith('-copy'));
        expect(pasted.map((t) => [t.id, t.parentId])).toEqual([
            ['phase-copy', null],
            ['child-copy', 'phase-copy']
        ]);
        expect(model.tasks).toHaveLength(4);
        await result.value.commit();
        expect(log.committed).toBe(1);
        result.value.cancel();
        expect(log.cancelled).toBe(1);
        expect(typeof result.value.getProposal).toBe('function');
    });

    it('rejects external dependencies by default, omits them or maps them', async () => {
        const model = fixtureModel();
        const { store } = fakeStore(model);
        const captured = captureGanttClipboard(snapshotOf(model), [{ projectId: 'delivery', taskId: 'build' }]);
        if (!captured.ok) throw new Error('capture');
        const rejected = await previewGanttPaste(store, captured.value.native, { projectId: 'delivery' });
        expect(!rejected.ok && rejected.diagnostics[0]!.code).toBe('paste-external-link');
        const omitted = await previewGanttPaste(store, captured.value.native, { projectId: 'delivery', externalLinks: 'omit' });
        expect(omitted.ok && omitted.value.idMap.dependencies).toEqual([]);
        const unmapped = await previewGanttPaste(store, captured.value.native, { projectId: 'delivery', externalLinks: 'map' });
        expect(unmapped.ok).toBe(false);
        const mapped = await previewGanttPaste(store, captured.value.native, {
            projectId: 'delivery',
            externalLinks: 'map',
            externalTaskMap: [{ from: { projectId: 'delivery', taskId: 'inspect' }, to: { projectId: 'delivery', taskId: 'inspect' } }]
        });
        expect(mapped.ok && mapped.value.idMap.dependencies).toHaveLength(1);
        expect(mapped.ok && mapped.value.idMap.assignments).toHaveLength(1);
    });

    it('edits target tasks from mapped TSV: names, durations with a unit, dates with an intent', async () => {
        const model = fixtureModel();
        const { store, log } = fakeStore(model);
        const result = await previewGanttPaste(store, 'Renamed\t2\t2026-11-18T08:00:00Z', {
            projectId: 'delivery',
            target: [{ projectId: 'delivery', taskId: 'build' }],
            columns: [{ field: 'name' }, { field: 'duration', unit: 'hour' }, { field: 'start', intent: 'manual' }]
        });
        expect(result.ok).toBe(true);
        const task = log.result!.tasks.find((t) => t.id === 'build')!;
        expect(task.name).toBe('Renamed');
        expect(task.duration).toEqual({ basis: 'working', unit: 'second', value: '7200' });
        expect(task.start).toBe('2026-11-18T08:00:00Z');
        expect(task.mode).toBe('manual');
    });

    it('creates tasks from rows when there is no target, and round-trips the captured TSV', async () => {
        const model = fixtureModel();
        const { store, log } = fakeStore(model);
        const result = await previewGanttPaste(store, 'One\t3\nTwo\t1', { projectId: 'delivery', columns: [{ field: 'name' }, { field: 'duration', unit: 'hour' }] });
        expect(result.ok).toBe(true);
        expect(log.result!.tasks.filter((t) => ['One', 'Two'].includes(t.name))).toHaveLength(2);
        const captured = captureGanttClipboard(snapshotOf(model), [{ projectId: 'delivery', taskId: 'build' }]);
        if (!captured.ok) throw new Error('capture');
        const back = await previewGanttPaste(store, captured.value.tsv, { projectId: 'delivery', columns: CAPTURE_PASTE_COLUMNS, target: [{ projectId: 'delivery', taskId: 'build' }] });
        expect(back.ok).toBe(true);
        expect(log.result!.tasks.find((t) => t.id === 'build')!.completion?.physical).toBe('0.25');
    });

    it('never writes a partial result: invalid cells, shapes, units and intents fail the whole paste', async () => {
        const model = fixtureModel();
        const { store, log } = fakeStore(model);
        const bad = await previewGanttPaste(store, 'A\t1\nB\tfour', { projectId: 'delivery', columns: [{ field: 'name' }, { field: 'duration', unit: 'hour' }] });
        expect(!bad.ok && bad.diagnostics[0]!.code).toBe('paste-value-invalid');
        const shape = await previewGanttPaste(store, 'A\nB\nC', {
            projectId: 'delivery',
            target: [
                { projectId: 'delivery', taskId: 'build' },
                { projectId: 'delivery', taskId: 'inspect' }
            ],
            columns: [{ field: 'name' }]
        });
        expect(!shape.ok && shape.diagnostics[0]!.code).toBe('paste-shape');
        const intent = await previewGanttPaste(store, 'x', { projectId: 'delivery', columns: [{ field: 'start' }] as never });
        expect(!intent.ok && intent.diagnostics[0]!.code).toBe('paste-intent-required');
        const unit = await previewGanttPaste(store, '1', { projectId: 'delivery', columns: [{ field: 'work' }] as never });
        expect(!unit.ok && unit.diagnostics[0]!.code).toBe('paste-unit-required');
        const columns = await previewGanttPaste(store, 'x', { projectId: 'delivery' });
        expect(!columns.ok && columns.diagnostics[0]!.code).toBe('paste-columns-required');
        const project = await previewGanttPaste(store, 'x', { projectId: 'nope', columns: [{ field: 'name' }] });
        expect(!project.ok && project.diagnostics[0]!.code).toBe('paste-project-missing');
        expect(log.transaction).toBeUndefined();
    });

    it('escapes formulas on paste by default and rejects them under the reject policy', async () => {
        const model = fixtureModel();
        const { store, log } = fakeStore(model);
        const escaped = await previewGanttPaste(store, "'=SUM(A1)", { projectId: 'delivery', columns: [{ field: 'name' }] });
        expect(escaped.ok).toBe(true);
        expect(log.result!.tasks.some((t) => t.name === '=SUM(A1)')).toBe(true);
        const rejected = await previewGanttPaste(store, '=SUM(A1)', { projectId: 'delivery', columns: [{ field: 'name' }], formulaPolicy: 'reject' });
        expect(rejected.ok).toBe(false);
    });
});
