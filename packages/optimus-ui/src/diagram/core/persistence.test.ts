import { describe, expect, it } from 'vitest';
import type { DiagramMigrationProfile, DiagramModel, DiagramPersistenceState, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { createDiagramAbortController } from './abort';
import { createDiagramPersistenceCodec, createDiagramPersistenceController, DiagramJsonCodec } from './persistence';
import { serializeDiagramModel } from './model';
import { createDiagramStore } from './store';

const sample = (): DiagramModel => ({
    schemaVersion: 1,
    id: 'doc',
    pages: [{ id: 'page', name: 'Page' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [{ id: 'a', pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x: 0, y: 0, width: 100, height: 50 }, rotation: 0, ports: [], labels: [] }],
    connectors: []
});

const store = (options = {}): DiagramStore => {
    const r = createDiagramStore(sample(), options);

    if (!r.ok) throw new Error('store');

    return r.value;
};

let n = 0;
const edit = (s: DiagramStore, x: number) => s.transact({ id: `e${++n}`, origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'a', changes: { bounds: { x, y: 0, width: 100, height: 50 } } }] });
const textOf = (model: DiagramModel) => {
    const r = serializeDiagramModel(model);

    if (!r.ok) throw new Error('serialize');

    return r.value;
};
const deferred = <T = void>() => {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });

    return { promise, resolve, reject };
};

describe('createDiagramAbortController', () => {
    it('aborts once, notifies listeners and survives a throwing one', () => {
        const c = createDiagramAbortController();
        const seen: string[] = [];

        c.signal.addEventListener('abort', () => {
            throw new Error('x');
        });
        c.signal.addEventListener('abort', () => seen.push('a'));

        const removed = () => seen.push('removed');

        c.signal.addEventListener('abort', removed);
        c.signal.removeEventListener('abort', removed);

        expect(c.signal.aborted).toBe(false);
        c.abort();
        c.abort();

        expect(c.signal.aborted).toBe(true);
        expect(seen).toEqual(['a']);
    });
});

describe('DiagramJsonCodec', () => {
    const profile: DiagramMigrationProfile = {
        format: 'acme.diagram',
        currentVersion: 3,
        steps: [
            { from: 1, to: 2, migrate: (p) => ({ ...(p as object), pages: (p as any).sheets }) as never },
            { from: 2, to: 3, migrate: (p) => ({ schemaVersion: 1, id: (p as any).id, pages: (p as any).pages, layers: [], nodes: [], connectors: [] }) }
        ]
    };
    const v1 = () => JSON.stringify({ format: 'acme.diagram', version: 1, payload: { id: 'old', sheets: [{ id: 'p', name: 'P' }] } });

    it('decodes native JSON', () => {
        const r = new DiagramJsonCodec().decode(textOf(sample()));

        expect(r).toEqual({ ok: true, model: sample(), migrations: [] });
    });

    it('reports invalid JSON, wrong types, oversized text and unsupported versions', () => {
        const codec = createDiagramPersistenceCodec();

        expect(codec.decode('{').ok).toBe(false);
        expect(codec.decode(5 as never).ok).toBe(false);
        expect(codec.decode(JSON.stringify({ ...sample(), schemaVersion: 2 }))).toMatchObject({ ok: false, diagnostics: [{ code: 'unsupported-version' }] });
        expect(codec.decode(' '.repeat(16_000_001))).toMatchObject({ ok: false, diagnostics: [{ code: 'resource-limit' }] });
        expect(codec.decode(JSON.stringify({ ...sample(), nodes: [{ id: 'x' }] })).ok).toBe(false);
    });

    it('migrates a registered envelope step by step to native content', () => {
        const r = new DiagramJsonCodec([profile]).decode(v1());

        expect(r).toMatchObject({
            ok: true,
            migrations: [
                { from: 1, to: 2 },
                { from: 2, to: 3 }
            ]
        });
        expect(r.ok && r.model.pages).toEqual([{ id: 'p', name: 'P' }]);
    });

    it('starts from the version the envelope has', () => {
        const r = new DiagramJsonCodec([profile]).decode(JSON.stringify({ format: 'acme.diagram', version: 3, payload: sample() }));

        expect(r).toMatchObject({ ok: true, migrations: [] });
    });

    it('reports unknown formats, future versions, chain gaps and failed steps separately', () => {
        const codec = new DiagramJsonCodec([
            profile,
            { format: 'gap', currentVersion: 3, steps: [{ from: 1, to: 2, migrate: (p) => p }] },
            {
                format: 'boom',
                currentVersion: 2,
                steps: [
                    {
                        from: 1,
                        to: 2,
                        migrate: () => {
                            throw new Error('secret');
                        }
                    }
                ]
            }
        ]);
        const code = (value: unknown) => {
            const r = codec.decode(JSON.stringify(value));

            return r.ok ? 'ok' : r.diagnostics[0].code;
        };

        expect(code({ format: 'nope', version: 1, payload: {} })).toBe('unknown-format');
        expect(code({ format: 'acme.diagram', version: 9, payload: {} })).toBe('unsupported-version');
        expect(code({ format: 'acme.diagram', version: 0, payload: {} })).toBe('invalid-schema');
        expect(code({ format: 'gap', version: 2, payload: {} })).toBe('migration-gap');
        expect(code({ format: 'boom', version: 1, payload: {} })).toBe('migration-failed');
        expect(JSON.stringify(codec.decode(JSON.stringify({ format: 'boom', version: 1, payload: {} })))).not.toContain('secret');
        expect(code({ format: 'acme.diagram', version: 1, payload: 5, extra: 1 })).toBe('invalid-schema');
    });

    it('validates the migrated payload as native content', () => {
        const r = new DiagramJsonCodec([profile]).decode(JSON.stringify({ format: 'acme.diagram', version: 1, payload: { id: 'x', sheets: 'nope' } }));

        expect(r).toMatchObject({ ok: false, diagnostics: [{ path: expect.stringMatching(/^\/payload/) }] });
    });

    it('hands steps detached, frozen data and freezes registered profiles', () => {
        let frozen: boolean | undefined;
        const steps = [
            {
                from: 1,
                to: 2,
                migrate: (p: unknown) => {
                    frozen = Object.isFrozen(p);

                    return sample() as never;
                }
            }
        ];
        const codec = new DiagramJsonCodec([{ format: 'f', currentVersion: 2, steps }]);

        steps.length = 0;

        expect(codec.decode(JSON.stringify({ format: 'f', version: 1, payload: {} })).ok).toBe(true);
        expect(frozen).toBe(true);
    });

    it('refuses invalid profiles at registration', () => {
        const step = (from: number, to: number) => ({ from, to, migrate: (p: never) => p });
        const bad: DiagramMigrationProfile[] = [
            { format: '1bad', currentVersion: 2, steps: [] },
            { format: 'ok', currentVersion: 0, steps: [] },
            { format: 'ok', currentVersion: 2, steps: [step(2, 2)] },
            { format: 'ok', currentVersion: 2, steps: [step(2, 1)] },
            { format: 'ok', currentVersion: 2, steps: [step(1, 3)] },
            { format: 'ok', currentVersion: 3, steps: [step(1, 2), step(1, 3)] },
            { format: 'ok', currentVersion: 2, steps: [{ from: 1, to: 2 } as never] }
        ];

        for (const profile of bad) expect(() => new DiagramJsonCodec([profile])).toThrow();

        expect(
            () =>
                new DiagramJsonCodec([
                    { format: 'dup', currentVersion: 1, steps: [] },
                    { format: 'dup', currentVersion: 1, steps: [] }
                ])
        ).toThrow();
        expect(() => new DiagramJsonCodec(Array.from({ length: 17 }, (_, i) => ({ format: `f${i}`, currentVersion: 1, steps: [] })))).toThrow();
    });
});

describe('createDiagramPersistenceController', () => {
    describe('import', () => {
        it('replaces the model as one undoable transaction with import origin', () => {
            const s = store();
            const origins: string[] = [];
            const next = { ...sample(), id: 'imported', nodes: [] };

            s.subscribeCommits((c) => origins.push(c.origin.kind));

            const p = createDiagramPersistenceController({ store: s });
            const state = p.import(textOf(next));

            expect(state.status).toBe('committed');
            expect(state.transaction?.status).toBe('committed');
            expect(s.getSnapshot().id).toBe('imported');
            expect(origins).toEqual(['import']);
            expect(s.undo('u').status).toBe('committed');
            expect(s.getOrder('nodes')).toEqual(['a']);
        });

        it('keeps the model and history when the text is invalid', () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });
            const state = p.import('{ nope');

            expect(state.status).toBe('error');
            expect(state.diagnostics[0].code).toBe('invalid-json');
            expect(s.revision).toBe(0);
            expect(s.historySize).toBe(0);
        });

        it('reports noop for identical content', () => {
            const s = store();

            expect(createDiagramPersistenceController({ store: s }).import(textOf(sample())).status).toBe('noop');
        });

        it('waits for the host in controlled mode', () => {
            const s = store({ mode: 'controlled' });
            const p = createDiagramPersistenceController({ store: s });

            expect(p.import(textOf({ ...sample(), id: 'x' })).status).toBe('pending');
            expect(s.getSnapshot().id).toBe('doc');
            expect(p.import(textOf(sample())).diagnostics[0].code).toBe('busy');
        });

        it('is blocked by an active preview', () => {
            const s = store();

            s.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0 });

            expect(createDiagramPersistenceController({ store: s }).import(textOf(sample())).diagnostics[0].code).toBe('busy');
        });

        it('uses the codec it is given', () => {
            const s = store();
            const codec = createDiagramPersistenceCodec([{ format: 'f', currentVersion: 2, steps: [{ from: 1, to: 2, migrate: () => ({ ...sample(), id: 'migrated' }) as never }] }]);
            const p = createDiagramPersistenceController({ store: s, codec });

            expect(p.import(JSON.stringify({ format: 'f', version: 1, payload: {} })).status).toBe('committed');
            expect(s.getSnapshot().id).toBe('migrated');
        });
    });

    describe('save', () => {
        it('saves the exact checkpoint bytes and acknowledges it', async () => {
            const s = store();

            edit(s, 5);

            const p = createDiagramPersistenceController({ store: s });
            const calls: { text: string; revision: number; requestId: string }[] = [];
            const state = await p.save(async (text, ctx) => {
                calls.push({ text, revision: ctx.revision, requestId: ctx.requestId });
            });

            expect(state).toMatchObject({ status: 'saved', checkpointRevision: 1, remoteAcknowledged: true, diagnostics: [] });
            expect(calls[0].text).toBe(textOf(s.getSnapshot() as DiagramModel));
            expect(calls[0].revision).toBe(1);
            expect(calls[0].requestId).toBe(state.requestId);
            expect(s.isDirty).toBe(false);
            expect(s.acknowledgedSaveRevision).toBe(1);
        });

        it('goes through saving and reports each state to subscribers', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });
            const seen: string[] = [];
            const off = p.subscribe((st) => seen.push(st.status));

            edit(s, 5);
            await p.save(async () => undefined);
            off();
            await p.save(async () => undefined);

            expect(seen).toEqual(['saving', 'saved']);
            expect(p.state.status).toBe('saved');
        });

        it('does not mark edits made during the save as saved', async () => {
            const s = store();
            const gate = deferred();
            const p = createDiagramPersistenceController({ store: s });

            edit(s, 5);

            const running = p.save(() => gate.promise);

            edit(s, 6);
            gate.resolve();

            const state = await running;

            expect(state).toMatchObject({ status: 'saved', checkpointRevision: 1 });
            expect(s.isDirty).toBe(true);
            expect(s.acknowledgedSaveRevision).toBe(1);
        });

        it('keeps the store dirty and reports a provider error when the save fails', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });

            edit(s, 5);

            const state = await p.save(() => Promise.reject(new Error('disk full')));

            expect(state).toMatchObject({ status: 'error', remoteAcknowledged: false, checkpointRevision: 1 });
            expect(state.diagnostics[0].code).toBe('provider-error');
            expect(JSON.stringify(state)).not.toContain('disk full');
            expect(s.isDirty).toBe(true);
        });

        it('retries a failed save with its original bytes and checkpoint, never newer edits', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });
            const texts: string[] = [];
            const ids: string[] = [];
            let fail = true;
            const saver = async (text: string, ctx: { requestId: string; revision: number }) => {
                texts.push(text);
                ids.push(ctx.requestId);

                if (fail) throw new Error('x');
            };

            edit(s, 5);
            await p.save(saver);
            edit(s, 6);
            fail = false;

            const state = await p.retry();

            expect(texts[1]).toBe(texts[0]);
            expect(ids[1]).not.toBe(ids[0]);
            expect(state).toMatchObject({ status: 'saved', checkpointRevision: 1 });
            expect(s.isDirty).toBe(true);
        });

        it('stores remotely but withholds the local acknowledgement when a preview is active at the end', async () => {
            const s = store();
            const gate = deferred();
            const p = createDiagramPersistenceController({ store: s });

            edit(s, 5);

            const running = p.save(() => gate.promise);

            s.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0 });
            gate.resolve();

            const state = await running;

            expect(state).toMatchObject({ status: 'stale', remoteAcknowledged: true });
            expect(s.acknowledgedSaveRevision).toBe(0);
        });

        it('does not start while a proposal is pending', async () => {
            const s = store({ mode: 'controlled' });
            const p = createDiagramPersistenceController({ store: s });
            let called = false;

            s.transact({ id: 'p', origin: { kind: 'user' }, commands: [{ kind: 'update', collection: 'nodes', id: 'a', changes: { rotation: 1 } }] });

            const state = await p.save(async () => void (called = true));

            expect(state.diagnostics[0].code).toBe('busy');
            expect(called).toBe(false);
        });

        it('cancels locally at once and ignores the late provider answer', async () => {
            const s = store();
            const gate = deferred();
            const p = createDiagramPersistenceController({ store: s });
            let aborted = false;

            edit(s, 5);

            const running = p.save((_text, ctx) => {
                ctx.signal.addEventListener('abort', () => (aborted = true));

                return gate.promise;
            });

            p.cancel();

            expect(p.state.status).toBe('cancelled');
            expect(aborted).toBe(true);

            gate.resolve();

            expect((await running).status).toBe('cancelled');
            expect(s.isDirty).toBe(true);
        });

        it('lets the newest operation win', async () => {
            const s = store();
            const first = deferred();
            const p = createDiagramPersistenceController({ store: s });

            edit(s, 5);

            const a = p.save(() => first.promise);
            const b = p.save(async () => undefined);

            first.resolve();

            expect((await b).status).toBe('saved');
            expect((await a).status).toBe('saved');
            expect(p.state.requestId).toBeDefined();
            expect(s.acknowledgedSaveRevision).toBe(1);
        });
    });

    describe('load', () => {
        it('decodes the text and replaces the model', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });
            const state = await p.load(async () => textOf({ ...sample(), id: 'loaded' }));

            expect(state.status).toBe('committed');
            expect(s.getSnapshot().id).toBe('loaded');
        });

        it('passes the request context to the loader', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });
            let seen: { requestId: string; revision: number } | undefined;

            await p.load(async (ctx) => {
                seen = ctx;

                return textOf(sample());
            });

            expect(seen).toMatchObject({ revision: 0, requestId: expect.any(String) });
        });

        it('is stale when the model changed while loading, and replaces nothing', async () => {
            const s = store();
            const gate = deferred<string>();
            const p = createDiagramPersistenceController({ store: s });
            const running = p.load(() => gate.promise);

            edit(s, 9);
            gate.resolve(textOf({ ...sample(), id: 'late' }));

            const state = await running;

            expect(state.status).toBe('stale');
            expect(s.getSnapshot().id).toBe('doc');
        });

        it('reports provider and decode errors without touching the model', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });

            expect((await p.load(() => Promise.reject(new Error('x')))).diagnostics[0].code).toBe('provider-error');
            expect((await p.load(async () => 'garbage')).diagnostics[0].code).toBe('invalid-json');
            expect(s.revision).toBe(0);
        });

        it('can be cancelled', async () => {
            const s = store();
            const gate = deferred<string>();
            const p = createDiagramPersistenceController({ store: s });
            const running = p.load(() => gate.promise);

            expect(p.state.status).toBe('loading');
            p.cancel();
            gate.resolve(textOf({ ...sample(), id: 'late' }));

            expect((await running).status).toBe('cancelled');
            expect(s.getSnapshot().id).toBe('doc');
        });

        it('retries a load with its loader', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });
            let attempts = 0;

            await p.load(async () => {
                attempts++;

                if (attempts === 1) throw new Error('x');

                return textOf({ ...sample(), id: 'second' });
            });

            expect((await p.retry()).status).toBe('committed');
            expect(s.getSnapshot().id).toBe('second');
        });
    });

    describe('lifecycle', () => {
        it('starts idle and reports an error when there is nothing to retry', async () => {
            const p = createDiagramPersistenceController({ store: store() });

            expect(p.state).toEqual({ status: 'idle', diagnostics: [] });
            expect((await p.retry()).status).toBe('error');
        });

        it('ignores cancel when nothing is running', () => {
            const p = createDiagramPersistenceController({ store: store() });

            p.cancel();

            expect(p.state.status).toBe('idle');
        });

        it('ends work on dispose, drops listeners and ignores later calls', async () => {
            const s = store();
            const gate = deferred();
            const p = createDiagramPersistenceController({ store: s });
            const seen: string[] = [];

            p.subscribe((st) => seen.push(st.status));
            edit(s, 5);

            const running = p.save(() => gate.promise);

            p.dispose();
            gate.resolve();

            const states: DiagramPersistenceState[] = [await running, await p.save(async () => undefined), await p.load(async () => ''), await p.retry(), p.import('{}')];

            expect(states.every((st) => st.status === 'disposed')).toBe(true);
            expect(seen).toEqual(['saving', 'disposed']);
            expect(s.isDirty).toBe(true);
        });

        it('survives a throwing listener', async () => {
            const s = store();
            const p = createDiagramPersistenceController({ store: s });

            p.subscribe(() => {
                throw new Error('x');
            });

            expect((await p.save(async () => undefined)).status).toBe('saved');
        });
    });
});
