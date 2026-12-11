import { describe, expect, it, vi } from 'vitest';
import type { GanttCommit, GanttModel, GanttModelInput, GanttProposal, GanttStore, GanttTaskRecord, GanttTransaction } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './model';
import { authoredEqual, createGanttStore } from './store';

const start = '2026-11-16T09:00:00Z';
const office = { id: 'office', name: 'Office', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 as const }] })) };
const lag0 = { kind: 'duration', sign: 1, value: { value: 0, unit: 'hour' }, calendar: { kind: 'successor' } } as const;
const dep = (id: string, from: string, to: string) => ({ id, projectId: 'release', from: { projectId: 'release', taskId: from }, to: { projectId: 'release', taskId: to }, type: 'FS', lag: lag0 }) as never;

const plan = (extra: Partial<GanttModelInput> = {}): GanttModel => {
    const created = createGanttModel({
        id: 'plan',
        projects: [{ id: 'release', name: 'Release', zone: 'UTC', calendarId: 'office', anchor: start, analysisStart: start }],
        calendars: [office],
        tasks: [
            { id: 'brief', name: 'Manual briefing', mode: 'manual', start, finish: '2026-11-16T11:00:00Z' },
            { id: 'build', name: 'Build', duration: { value: 4, unit: 'hour' } },
            { id: 'review', name: 'Review', duration: { value: 4, unit: 'hour' } }
        ],
        dependencies: [dep('brief-build', 'brief', 'build'), dep('build-review', 'build', 'review')],
        ...extra
    } as GanttModelInput);
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
};

let counter = 0;
const tx = (store: GanttStore, commands: GanttTransaction['commands'], extra: Partial<GanttTransaction> = {}): GanttTransaction => ({ base: store.getVersionContext(), commands, id: `tx-${++counter}`, origin: { kind: 'api' }, ...extra });
const open = async (options: Partial<Parameters<typeof createGanttStore>[1]> = {}, model: GanttModel = plan()): Promise<GanttStore> => {
    const created = createGanttStore(model, { calculation: { kind: 'project', projectId: 'release' }, ...options });
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    await created.value.calculate({});
    return created.value;
};
const taskOf = (store: GanttStore, id: string): GanttTaskRecord => store.getSnapshot().model.tasks.find((task) => task.id === id) as GanttTaskRecord;
const withDuration = (task: GanttTaskRecord, hours: number): GanttTransaction['commands'][number] => ({ collection: 'tasks', kind: 'put', record: { ...task, duration: { basis: 'working', unit: 'second', value: String(hours * 3600) } } }) as never;
const finishOf = (store: GanttStore, id: string): string | undefined => store.getSnapshot().schedule?.tasks.find(({ task }) => task.taskId === id)?.finish;

describe('createGanttStore', () => {
    it('starts pending, calculates on demand and caches snapshots', async () => {
        const created = createGanttStore(plan(), { calculation: { kind: 'project', projectId: 'release' } });
        if (!created.ok) throw new Error('store');
        const store = created.value;
        expect(store.getSnapshot().status).toBe('pending');
        expect(store.getSnapshot().schedule).toBeNull();
        expect(store.getSnapshot()).toBe(store.getServerSnapshot());
        const listener = vi.fn();
        store.subscribe(listener);
        const calculated = await store.calculate({});
        expect(calculated.ok).toBe(true);
        expect(store.getSnapshot().status).toBe('ready');
        expect(listener).toHaveBeenCalledTimes(1);
        expect(store.getSnapshot()).toBe(store.getSnapshot());
        expect(store.getPublication().ref.context.editRevision).toBe(0);
    });
    it('rejects an invalid model or an unknown project', () => {
        expect(createGanttStore({ id: '' } as never, { calculation: { kind: 'inspect' } }).ok).toBe(false);
        expect(createGanttStore(plan(), { calculation: { kind: 'project', projectId: 'missing' } }).ok).toBe(false);
    });
    it('an inspection store reads but never edits', async () => {
        const created = createGanttStore(plan(), { calculation: { kind: 'inspect' } });
        if (!created.ok) throw new Error('store');
        expect(created.value.getSnapshot().status).toBe('inspection');
        const outcome = await created.value.transact(tx(created.value, []));
        expect(outcome.status).toBe('rejected');
        expect((await created.value.calculate({})).ok).toBe(false);
    });
});

describe('managed transactions', () => {
    it('commits an atomic edit, advances the revision and reports deltas', async () => {
        const store = await open();
        const commits: GanttCommit[] = [];
        store.subscribeCommits((commit) => commits.push(commit as GanttCommit));
        expect(finishOf(store, 'review')).toBe('2026-11-17T11:00:00Z');
        const outcome = await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 8)]));
        expect(outcome.status).toBe('committed');
        expect(outcome.context.editRevision).toBe(1);
        expect(finishOf(store, 'review')).toBe('2026-11-17T15:00:00Z');
        expect(commits).toHaveLength(1);
        expect(commits[0].authored.records.map(({ collection, key }) => [collection, (key as { id: string }).id])).toEqual([['tasks', 'build']]);
        expect(commits[0].scheduled.tasks.map(({ key }) => key.taskId)).toEqual(expect.arrayContaining(['build', 'review']));
        expect(commits[0].publication.context.editRevision).toBe(1);
        expect(commits[0].basePublication.context.editRevision).toBe(0);
        expect(store.getPublication().dirty).toBe(true);
        expect(store.getPublication().canUndo).toBe(true);
    });
    it('is a noop for an identical record and creates no history', async () => {
        const store = await open();
        const outcome = await store.transact(tx(store, [{ collection: 'tasks', kind: 'put', record: taskOf(store, 'build') } as never]));
        expect(outcome.status).toBe('noop');
        expect(store.getPublication().canUndo).toBe(false);
        expect(store.getVersionContext().editRevision).toBe(0);
    });
    it('reports stale bases and duplicate transaction IDs', async () => {
        const store = await open();
        const first = tx(store, [withDuration(taskOf(store, 'build'), 2)]);
        const old = tx(store, [withDuration(taskOf(store, 'review'), 2)]);
        expect((await store.transact(first)).status).toBe('committed');
        expect((await store.transact(first)).status).toBe('duplicate');
        const stale = await store.transact(old);
        expect(stale.status).toBe('stale');
        expect(stale.diagnostics[0].code).toBe('stale-revision');
    });
    it('rejects invalid commands and invalid candidates atomically', async () => {
        const store = await open();
        const missing = await store.transact(tx(store, [{ kind: 'move-task', order: 0, parentId: null, task: { projectId: 'release', taskId: 'nope' } }]));
        expect(missing.status).toBe('rejected');
        const dangling = await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2), { collection: 'tasks', key: { id: 'review', kind: 'entity', projectId: 'release' }, kind: 'remove' } as never]));
        expect(dangling.status).toBe('rejected');
        expect(dangling.diagnostics.some(({ code }) => code === 'invalid-reference')).toBe(true);
        expect(taskOf(store, 'build').duration?.value).toBe('14400');
        const extension = await store.transact(tx(store, [{ kind: 'extension', value: { namespace: 'x', requiredForCalculation: false } } as never]));
        expect(extension.status).toBe('rejected');
        expect(extension.diagnostics[0].code).toBe('unsupported-command');
    });
    it('requires a feasible schedule unless the transaction allows a conflict', async () => {
        const store = await open();
        const conflicting = (id?: boolean): GanttTransaction =>
            tx(store, [{ collection: 'tasks', kind: 'put', record: { ...taskOf(store, 'build'), constraint: { kind: 'must-start', at: start } } } as never], id ? { calculationPolicy: 'allow-conflicted' } : {});
        const refused = await store.transact(conflicting());
        expect(refused.status).toBe('rejected');
        expect(refused.diagnostics.length).toBeGreaterThan(0);
        expect(taskOf(store, 'build').constraint.kind).toBe('asap');
        const accepted = await store.transact(conflicting(true));
        expect(accepted.status).toBe('committed');
        expect(store.getSnapshot().status).toBe('conflicted');
        expect(store.getSnapshot().schedule?.dependencies.find(({ dependencyId }) => dependencyId === 'brief-build')?.status).toBe('violated');
    });
    it('lets the host policy veto an edit', async () => {
        const seen: GanttProposal[] = [];
        const store = await open({
            beforeTransaction: (review) => {
                seen.push(review.readProposal() as GanttProposal);
                return false;
            }
        });
        const outcome = await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]));
        expect(outcome.status).toBe('rejected');
        expect(outcome.diagnostics[0].code).toBe('transaction-veto');
        expect(seen).toHaveLength(1);
        expect(seen[0].candidate.editRevision).toBe(1);
        expect(store.getVersionContext().editRevision).toBe(0);
    });
    it('previews a candidate and commits it later, rechecking the base', async () => {
        const store = await open();
        const preview = await store.preview(tx(store, [withDuration(taskOf(store, 'build'), 8)]));
        expect(preview.ok).toBe(true);
        if (!preview.ok) return;
        expect(preview.value.getProposal().schedule.tasks.find(({ task }) => task.taskId === 'review')?.finish).toBe('2026-11-17T15:00:00Z');
        expect(store.getVersionContext().editRevision).toBe(0);
        await store.transact(tx(store, [withDuration(taskOf(store, 'review'), 2)]));
        expect((await preview.value.commit()).status).toBe('stale');
    });
    it('moves tasks, keeping sibling order contiguous', async () => {
        const store = await open();
        const outcome = await store.transact(tx(store, [{ kind: 'move-task', order: 0, parentId: null, task: { projectId: 'release', taskId: 'review' } }]));
        expect(outcome.status).toBe('committed');
        const orders = Object.fromEntries(store.getSnapshot().model.tasks.map((task) => [task.id, task.order]));
        expect(orders).toEqual({ brief: 1, build: 2, review: 0 });
    });
    it('sets a date as a manual date or as a bound', async () => {
        const store = await open();
        await store.transact(tx(store, [{ at: '2026-11-17T13:00:00Z', edge: 'start', intent: 'bound', kind: 'set-task-date', task: { projectId: 'release', taskId: 'build' } }]));
        expect(taskOf(store, 'build').constraint).toEqual({ at: '2026-11-17T13:00:00Z', kind: 'start-not-before' });
        expect(store.getSnapshot().schedule?.tasks.find(({ task }) => task.taskId === 'build')?.start).toBe('2026-11-17T13:00:00Z');
    });
    it('captures a baseline from the accepted schedule', async () => {
        const store = await open();
        const outcome = await store.transact(tx(store, [{ at: '2026-11-16T08:00:00Z', id: 'approved', kind: 'capture-baseline', name: 'Approved', projectId: 'release' }]));
        expect(outcome.status).toBe('committed');
        const baseline = store.getSnapshot().model.baselines[0];
        expect(baseline.tasks.find(({ task }) => task.taskId === 'build')?.finish).toBe('2026-11-16T15:00:00Z');
    });
    it('protects recorded actuals from ordinary edits', async () => {
        const model = plan({ tasks: [{ id: 'a', name: 'A', duration: { value: 4, unit: 'hour' }, actuals: { segments: [{ id: 's', protected: true, range: { start, end: '2026-11-16T13:00:00Z' } }] } }] as never, dependencies: [] });
        const store = await open({}, model);
        const task = taskOf(store, 'a');
        const blocked = await store.transact(tx(store, [{ collection: 'tasks', kind: 'put', record: { ...task, actuals: { ...task.actuals, segments: [] } } } as never]));
        expect(blocked.status).toBe('rejected');
        expect(blocked.diagnostics[0].code).toBe('actuals-conflict');
        const corrected = await store.transact(tx(store, [{ actuals: { ...task.actuals, segments: [] }, kind: 'correct-actuals', reason: 'Logged by mistake', task: { projectId: 'release', taskId: 'a' } } as never]));
        expect(corrected.status).toBe('committed');
    });
    it('cancels with an aborted signal', async () => {
        const store = await open();
        const controller = new AbortController();
        const pending = store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]), { signal: controller.signal });
        controller.abort();
        expect((await pending).status).toBe('cancelled');
        expect(store.getVersionContext().editRevision).toBe(0);
    });
});

describe('history', () => {
    it('undoes and redoes through new revisions and discards redo after a new edit', async () => {
        const store = await open();
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 8)]));
        expect(store.getPublication().canUndo).toBe(true);
        const commits: GanttCommit[] = [];
        store.subscribeCommits((commit) => commits.push(commit as GanttCommit));
        const undone = await store.undo({ id: 'u1' });
        expect(undone.status).toBe('committed');
        expect(undone.context.editRevision).toBe(2);
        expect(taskOf(store, 'build').duration?.value).toBe('14400');
        expect(finishOf(store, 'review')).toBe('2026-11-17T11:00:00Z');
        expect(store.getPublication()).toMatchObject({ canRedo: true, canUndo: false, dirty: false });
        expect(commits[0].transaction.origin.kind).toBe('undo');
        const redone = await store.redo({ id: 'r1' });
        expect(redone.status).toBe('committed');
        expect(taskOf(store, 'build').duration?.value).toBe('28800');
        await store.undo({ id: 'u2' });
        await store.transact(tx(store, [withDuration(taskOf(store, 'review'), 2)]));
        expect(store.getPublication().canRedo).toBe(false);
        expect((await store.redo({ id: 'r2' })).status).toBe('noop');
    });
    it('honours the history limit', async () => {
        const store = await open({ historyLimit: 1 });
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]));
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 3)]));
        expect((await store.undo({ id: 'a' })).status).toBe('committed');
        expect((await store.undo({ id: 'b' })).status).toBe('noop');
    });
});

describe('controlled mode', () => {
    it('holds the proposal until the host accepts the exact transaction', async () => {
        const store = await open({ mode: 'controlled' });
        const proposals: GanttProposal[] = [];
        const commits: GanttCommit[] = [];
        store.subscribeProposals((proposal) => proposals.push(proposal as GanttProposal));
        store.subscribeCommits((commit) => commits.push(commit as GanttCommit));
        const transaction = tx(store, [withDuration(taskOf(store, 'build'), 8)]);
        const pending = await store.transact(transaction);
        expect(pending.status).toBe('pending');
        expect(proposals).toHaveLength(1);
        expect(proposals[0].candidate.editRevision).toBe(1);
        expect(taskOf(store, 'build').duration?.value).toBe('14400');
        expect((await store.transact(tx(store, [withDuration(taskOf(store, 'review'), 2)]))).status).toBe('rejected');
        const publication = store.getPublication().ref;
        const wrongRevision = store.acknowledge({ base: transaction.base, epoch: publication.epoch, instanceId: publication.instanceId, resultRevision: 7, status: 'accepted', transactionId: transaction.id });
        expect(wrongRevision.status).toBe('stale');
        const accepted = store.acknowledge({
            base: transaction.base,
            epoch: publication.epoch,
            hostVersion: { authority: 'api', token: 'v1' },
            instanceId: publication.instanceId,
            resultRevision: 1,
            status: 'accepted',
            transactionId: transaction.id
        });
        expect(accepted.status).toBe('committed');
        expect(taskOf(store, 'build').duration?.value).toBe('28800');
        expect(commits).toHaveLength(1);
        expect(store.getVersionContext().hostVersion).toEqual({ authority: 'api', token: 'v1' });
        expect(store.acknowledge({ base: transaction.base, epoch: publication.epoch, instanceId: publication.instanceId, resultRevision: 1, status: 'accepted', transactionId: transaction.id }).status).toBe('duplicate');
    });
    it('rejection discards the candidate and cancel clears a pending edit', async () => {
        const store = await open({ mode: 'controlled' });
        const transaction = tx(store, [withDuration(taskOf(store, 'build'), 8)]);
        await store.transact(transaction);
        const { epoch, instanceId } = store.getPublication().ref;
        const refused = store.acknowledge({
            base: transaction.base,
            diagnostics: [{ category: 'conflict', code: 'host-no', entities: [], message: 'No', path: '$', recoveries: [], severity: 'error' }],
            epoch,
            instanceId,
            status: 'rejected',
            transactionId: transaction.id
        });
        expect(refused.status).toBe('rejected');
        expect(refused.diagnostics[0].code).toBe('host-no');
        expect(store.getVersionContext().editRevision).toBe(0);
        const second = tx(store, [withDuration(taskOf(store, 'build'), 3)]);
        expect((await store.transact(second)).status).toBe('pending');
        expect(store.cancel(second.id).status).toBe('cancelled');
        expect(store.cancel('unknown').status).toBe('stale');
    });
    it('undo goes through the same proposal path', async () => {
        const store = await open({ mode: 'controlled' });
        const first = tx(store, [withDuration(taskOf(store, 'build'), 8)]);
        await store.transact(first);
        const ref = store.getPublication().ref;
        store.acknowledge({ base: first.base, epoch: ref.epoch, instanceId: ref.instanceId, resultRevision: 1, status: 'accepted', transactionId: first.id });
        const proposals: GanttProposal[] = [];
        store.subscribeProposals((proposal) => proposals.push(proposal as GanttProposal));
        expect((await store.undo({ id: 'u' })).status).toBe('pending');
        expect(proposals[0].transaction.commands[0].kind).toBe('replace-document');
        expect(proposals[0].candidate.editRevision).toBe(2);
        expect(store.getPublication().canUndo).toBe(true);
        store.acknowledge({ base: store.getVersionContext(), epoch: ref.epoch, instanceId: ref.instanceId, resultRevision: 2, status: 'accepted', transactionId: 'u' });
        expect(store.getPublication().canUndo).toBe(false);
        expect(store.getPublication().canRedo).toBe(true);
    });
});

describe('saving and synchronizing', () => {
    it('tracks dirty content through save checkpoints and never regresses', async () => {
        const store = await open();
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]));
        const early = store.createSaveCheckpoint();
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 3)]));
        const late = store.createSaveCheckpoint();
        expect(store.acknowledgeSave(late, { authority: 'api', token: '2' }).ok).toBe(true);
        expect(store.getPublication().dirty).toBe(false);
        expect(store.acknowledgeSave(early).ok).toBe(false);
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 5)]));
        expect(store.getPublication().dirty).toBe(true);
        expect(store.getVersionContext().hostVersion).toEqual({ authority: 'api', token: '2' });
    });
    it('synchronize replaces the authority, resets history and invalidates checkpoints', async () => {
        const store = await open();
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]));
        const checkpoint = store.createSaveCheckpoint();
        const ref = store.getPublication().ref;
        const replacement = plan({ name: 'Remote' } as never);
        const outcome = store.synchronize({ expected: { context: ref.context as never, epoch: ref.epoch, instanceId: ref.instanceId }, model: replacement, saved: true });
        expect(outcome.ok).toBe(true);
        expect(store.getSnapshot().model.name).toBe('Remote');
        expect(store.getSnapshot().schedule).toBeNull();
        expect(store.getPublication()).toMatchObject({ canRedo: false, canUndo: false, dirty: false, status: 'pending' });
        expect(store.acknowledgeSave(checkpoint).ok).toBe(false);
        expect(store.synchronize({ expected: { context: ref.context as never, epoch: ref.epoch, instanceId: ref.instanceId }, model: replacement, saved: true }).ok).toBe(false);
    });
});

describe('lifetime', () => {
    it('disposes once, drops observers and refuses later work', async () => {
        const store = await open();
        const listener = vi.fn();
        store.subscribe(listener);
        store.dispose();
        store.dispose();
        expect(listener).toHaveBeenCalledTimes(1);
        expect(store.getSnapshot().status).toBe('disposed');
        expect((await store.transact(tx(store, []))).status).toBe('rejected');
        expect((await store.calculate({})).ok).toBe(false);
    });
    it('reports observer errors without breaking the store', async () => {
        const errors: Error[] = [];
        const store = await open({ onObserverError: (error) => errors.push(error) });
        store.subscribe(() => {
            throw new Error('boom');
        });
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]));
        expect(errors.map(({ message }) => message)).toEqual(['boom']);
        expect(store.getVersionContext().editRevision).toBe(1);
    });
    it('lists capabilities without enabling deferred features', async () => {
        const store = await open();
        const byId = Object.fromEntries(store.getCapabilities().map((capability) => [capability.id, capability.status]));
        expect(byId['resource-leveling']).toBe('deferred');
        expect(byId['calculation']).toBe('enabled');
    });
    it('compares authored content ignoring revisions', async () => {
        const store = await open();
        const before = store.getSnapshot().model;
        await store.transact(tx(store, [withDuration(taskOf(store, 'build'), 2)]));
        expect(authoredEqual(before, store.getSnapshot().model)).toBe(false);
        await store.undo({ id: 'x' });
        expect(authoredEqual(before, store.getSnapshot().model)).toBe(true);
    });
});

describe('reschedule-remaining', () => {
    const progressed = (): GanttModel =>
        plan({
            tasks: [
                { id: 'brief', name: 'Manual briefing', mode: 'manual', start, finish: '2026-11-16T11:00:00Z' },
                {
                    id: 'build',
                    name: 'Build',
                    duration: { value: 16, unit: 'hour' },
                    actuals: { start, duration: { value: 4, unit: 'hour' }, segments: [{ id: 'a1', protected: true, range: { start, end: '2026-11-16T13:00:00Z' } }] }
                },
                { id: 'review', name: 'Review', duration: { value: 4, unit: 'hour' } }
            ] as never,
            dependencies: []
        });
    const after = '2026-11-18T09:00:00Z';

    it('records the status date and splits a partly done task into its history and the remaining work', async () => {
        const store = await open({}, progressed());
        const outcome = await store.transact(tx(store, [{ kind: 'reschedule-remaining', projectId: 'release', after, tasks: [{ projectId: 'release', taskId: 'build' }] }]));
        expect(outcome.status).toBe('committed');
        const build = taskOf(store, 'build');
        expect(build.segments.map(({ id, locked, order, start: at }) => [id, locked, order, at])).toEqual([
            ['actual', true, 0, start],
            ['remaining', false, 1, '2026-11-18T09:00:00Z']
        ]);
        expect(build.duration?.value).toBe('57600');
        expect(store.getSnapshot().model.projects[0].statusDate).toBe(after);
        const schedule = store.getSnapshot().schedule!.tasks.find(({ task }) => task.taskId === 'build')!;
        expect(schedule.segments.map(({ segmentId, range }) => [segmentId, range.start, range.end])).toEqual([
            ['actual', '2026-11-16T09:00:00Z', '2026-11-16T13:00:00Z'],
            ['remaining', '2026-11-18T09:00:00Z', '2026-11-19T13:00:00Z']
        ]);
    });
    it('rejects a foreign task and leaves manual and finished tasks alone', async () => {
        const store = await open({}, progressed());
        const foreign = await store.transact(tx(store, [{ kind: 'reschedule-remaining', projectId: 'release', after, tasks: [{ projectId: 'other', taskId: 'build' }] }]));
        expect(foreign.status).toBe('rejected');
        expect(foreign.diagnostics[0].code).toBe('invalid-reference');
        const manual = await store.transact(tx(store, [{ kind: 'reschedule-remaining', projectId: 'release', after, tasks: [{ projectId: 'release', taskId: 'brief' }] }]));
        expect(taskOf(store, 'brief').segments).toHaveLength(0);
        expect(manual.status === 'committed' || manual.status === 'noop').toBe(true);
    });
});
