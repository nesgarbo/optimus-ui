import { describe, expect, it } from 'vitest';
import type { DiagramClipboardTransport, DiagramConnectorRecord, DiagramModel, DiagramNodeRecord, DiagramNotationModule, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { captureDiagramClipboard, createDiagramClipboardController, DIAGRAM_CLIPBOARD_LIMITS, parseDiagramClipboard, planDiagramDuplicate, planDiagramPaste } from './clipboard';
import { isValidDiagramId } from './ids';
import { validateDiagramModel } from './model';
import { createDiagramStore } from './store';

const node = (id: string, x = 0, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x, y: 0, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });
const connector = (id: string, from: string, to: string, extra: Partial<DiagramConnectorRecord> = {}): DiagramConnectorRecord => ({
    id,
    pageId: 'page',
    layerId: 'layer',
    type: 'straight',
    source: { kind: 'node', nodeId: from },
    target: { kind: 'node', nodeId: to },
    waypoints: [],
    labels: [],
    ...extra
});

const sample = (): DiagramModel => ({
    schemaVersion: 1,
    id: 'doc',
    pages: [
        { id: 'page', name: 'Page' },
        { id: 'page2', name: 'Two' }
    ],
    layers: [
        { id: 'layer', pageId: 'page', name: 'Main' },
        { id: 'layer2', pageId: 'page2', name: 'Other' }
    ],
    nodes: [
        node('a', 0, { ports: [{ id: 'a-out', position: { x: 100, y: 25 } }], labels: [{ id: 'a-l', text: 'A', position: { x: 1, y: 1 } }] }),
        node('b', 300, { ports: [{ id: 'b-in', position: { x: 0, y: 0.5 }, mode: 'dynamic' }] }),
        node('outside', 600)
    ],
    connectors: [
        connector('c1', 'a', 'b', { source: { kind: 'node', nodeId: 'a', portId: 'a-out' }, target: { kind: 'node', nodeId: 'b', portId: 'b-in' }, waypoints: [{ x: 150, y: 25 }], labels: [{ id: 'c1-l', text: 'go', position: { x: 5, y: 5 } }] }),
        connector('c2', 'b', 'outside')
    ]
});

const store = (model: DiagramModel = sample(), options = {}): DiagramStore => {
    const r = createDiagramStore(model, options);

    if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));

    return r.value;
};

const target = { pageId: 'page', layerId: 'layer' };
const pastedNodes = (s: DiagramStore) => s.getSnapshot().nodes;

describe('captureDiagramClipboard', () => {
    it('captures nodes with their descendants and internal connectors into a valid, self-contained document', () => {
        const model = sample();

        model.nodes.push(node('kid', 10, { parentId: 'a' }));

        const r = captureDiagramClipboard(model, ['a', 'b']);

        expect(r.ok).toBe(true);

        if (!r.ok) return;

        const doc = r.fragment.document;

        expect(doc.nodes.map((n) => n.id)).toEqual(['a', 'b', 'kid']);
        expect(doc.connectors.map((c) => c.id)).toEqual(['c1']);
        expect(doc.pages.map((p) => p.id)).toEqual(['page']);
        expect(doc.layers.map((l) => l.id)).toEqual(['layer']);
        expect(r.fragment).toMatchObject({ format: 'primeui.diagram.fragment', version: 1, selectedIds: ['a', 'b'] });
        expect(validateDiagramModel(doc).ok).toBe(true);
        expect(JSON.parse(r.text)).toEqual(r.fragment);
    });

    it('leaves out connectors whose other end is not copied, unless selected themselves', () => {
        const r = captureDiagramClipboard(sample(), ['b']);

        expect(r.ok && r.fragment.document.connectors).toEqual([]);
    });

    it('turns an end outside the graph into a free point at the port, or at the center', () => {
        const r = captureDiagramClipboard(sample(), ['c1', 'c2']);

        expect(r.ok).toBe(true);

        if (!r.ok) return;

        const c1 = r.fragment.document.connectors.find((c) => c.id === 'c1')!;
        const c2 = r.fragment.document.connectors.find((c) => c.id === 'c2')!;

        expect(c1.source).toEqual({ kind: 'point', point: { x: 100, y: 25 } });
        // A dynamic port is a fraction of the node's size: (0, 0.5) of 100x50 at x=300.
        expect(c1.target).toEqual({ kind: 'point', point: { x: 300, y: 25 } });
        expect(c2.source).toEqual({ kind: 'point', point: { x: 350, y: 25 } });
        expect(c2.target).toEqual({ kind: 'point', point: { x: 650, y: 25 } });
        expect(r.fragment.document.nodes).toEqual([]);
    });

    it('stores a root whose parent was left behind in page-world coordinates', () => {
        const model = sample();

        model.nodes[0] = { ...model.nodes[0], bounds: { x: 100, y: 100, width: 200, height: 200 } };
        model.nodes.push(node('kid', 10, { parentId: 'a', attachment: { nodeId: 'b', side: 'top', offset: 0 } }));

        const r = captureDiagramClipboard(model, ['kid']);

        expect(r.ok).toBe(true);

        if (!r.ok) return;

        const kid = r.fragment.document.nodes[0];

        expect(kid.parentId).toBeUndefined();
        expect(kid.bounds).toMatchObject({ x: 110, y: 100 });
        expect(kid.attachment).toBeUndefined();
    });

    it('moves the coordinates of a connector whose parent stays behind', () => {
        const model = sample();

        model.nodes[0] = { ...model.nodes[0], bounds: { x: 100, y: 100, width: 200, height: 200 } };
        model.connectors.push(connector('free', 'a', 'a', { parentId: 'a', source: { kind: 'point', point: { x: 1, y: 2 } }, target: { kind: 'point', point: { x: 3, y: 4 } }, waypoints: [{ x: 5, y: 6 }] }));

        const r = captureDiagramClipboard(model, ['free']);

        expect(r.ok).toBe(true);

        if (!r.ok) return;

        const free = r.fragment.document.connectors[0];

        expect(free.parentId).toBeUndefined();
        expect(free.source).toEqual({ kind: 'point', point: { x: 101, y: 102 } });
        expect(free.waypoints).toEqual([{ x: 105, y: 106 }]);
    });

    it('keeps page links inside the fragment and turns external ones into provenance', () => {
        const model = sample();

        model.nodes[0] = { ...model.nodes[0], link: { pageId: 'page', nodeId: 'b' } };
        model.nodes[1] = { ...model.nodes[1], link: { pageId: 'page2' } };

        const r = captureDiagramClipboard(model, ['a', 'b']);

        expect(r.ok).toBe(true);

        if (!r.ok) return;

        const [a, b] = r.fragment.document.nodes;

        expect(a.link).toEqual({ pageId: 'page', nodeId: 'b' });
        expect(b.link).toBeUndefined();
        expect(b.extensions).toEqual({ primeuiClipboard: { link: { pageId: 'page2' } } });
    });

    it('marks notation envelopes without an owning module as unresolved', () => {
        const model = sample();

        model.nodes[0] = { ...model.nodes[0], extensions: { primeuiNotation: { module: 'uml', version: 1, data: { ref: 'b' } } } };

        const without = captureDiagramClipboard(model, ['a']);
        const withModule = captureDiagramClipboard(model, ['a'], { notationModules: [{ id: 'uml', validate: () => [] }] });

        expect(without.ok && (without.fragment.document.nodes[0].extensions as any).primeuiNotation).toEqual({ module: 'uml', version: 1, data: { ref: 'b' }, unresolved: true });
        expect(withModule.ok && (withModule.fragment.document.nodes[0].extensions as any).primeuiNotation.unresolved).toBeUndefined();
    });

    it('rejects an empty selection, an unknown ID and an oversized selection', () => {
        expect(captureDiagramClipboard(sample(), []).ok).toBe(false);

        const unknown = captureDiagramClipboard(sample(), ['a', 'ghost']);

        expect(!unknown.ok && unknown.diagnostics[0]).toMatchObject({ code: 'invalid-reference', path: '/ids/1' });

        const model = sample();

        for (let i = 0; i < DIAGRAM_CLIPBOARD_LIMITS.nodes + 1; i++) model.nodes.push(node(`n${i}`));

        const big = captureDiagramClipboard(
            model,
            model.nodes.map((n) => n.id)
        );

        expect(!big.ok && big.diagnostics[0].code).toBe('resource-limit');
    });

    it('ignores duplicate IDs in the selection', () => {
        const r = captureDiagramClipboard(sample(), ['a', 'a']);

        expect(r.ok && r.fragment.selectedIds).toEqual(['a']);
    });

    it('does not carry the model data over', () => {
        const model = { ...sample(), data: { secret: 1 }, extensions: { x: 1 } };
        const r = captureDiagramClipboard(model, ['a']);

        expect(r.ok && r.text).not.toContain('secret');
    });
});

describe('parseDiagramClipboard', () => {
    const fragment = () => {
        const r = captureDiagramClipboard(sample(), ['a', 'b']);

        if (!r.ok) throw new Error('capture');

        return JSON.parse(r.text);
    };
    const parse = (value: unknown) => parseDiagramClipboard(typeof value === 'string' ? value : JSON.stringify(value));

    it('round-trips a captured fragment', () => {
        const r = parse(fragment());

        expect(r.ok).toBe(true);
    });

    it('rejects text that is not a fragment', () => {
        expect(parse('{ nope').ok).toBe(false);
        expect(parse('[]').ok).toBe(false);
        expect(parse({ ...fragment(), format: 'other' }).ok).toBe(false);
        expect(parseDiagramClipboard(5 as never).ok).toBe(false);
    });

    it('rejects unknown versions, bad documents and unknown selected IDs', () => {
        const v = parse({ ...fragment(), version: 2 });

        expect(!v.ok && v.diagnostics[0].code).toBe('unsupported-version');

        const doc = fragment();

        doc.document.nodes[0].bounds.width = 0;

        const bad = parse(doc);

        expect(!bad.ok && bad.diagnostics[0].path).toBe('/document/nodes/0/bounds/width');
        expect(parse({ ...fragment(), selectedIds: ['ghost'] }).ok).toBe(false);
        expect(parse({ ...fragment(), selectedIds: [1] }).ok).toBe(false);
    });

    it('enforces the size limits', () => {
        const big = parseDiagramClipboard(' '.repeat(DIAGRAM_CLIPBOARD_LIMITS.textLength + 1));

        expect(!big.ok && big.diagnostics[0].code).toBe('resource-limit');

        const many = fragment();

        for (let i = 0; i < DIAGRAM_CLIPBOARD_LIMITS.nodes + 1; i++) many.document.nodes.push(node(`n${i}`));

        const r = parse(many);

        expect(!r.ok && r.diagnostics[0].code).toBe('resource-limit');
    });
});

describe('planDiagramPaste', () => {
    const capture = (ids: string[], model = sample()) => {
        const r = captureDiagramClipboard(model, ids);

        if (!r.ok) throw new Error('capture');

        return r;
    };

    it('adds the subgraph with fresh IDs, the default offset and remapped references', () => {
        const s = store();
        const plan = planDiagramPaste(s.getSnapshot(), capture(['a', 'b']).text, target);

        expect(plan.ok).toBe(true);

        if (!plan.ok) return;

        expect(s.transact({ id: 'p', origin: { kind: 'user' }, commands: plan.commands }).status).toBe('committed');
        expect(plan.createdIds).toHaveLength(3);
        expect(plan.createdIds.every((id) => !['a', 'b', 'c1'].includes(id) && isValidDiagramId(id))).toBe(true);

        const [na, nb] = plan.createdIds.slice(0, 2).map((id) => s.getRecord('nodes', id)!);

        expect(na.bounds).toMatchObject({ x: 24, y: 24 });
        expect(nb.bounds).toMatchObject({ x: 324, y: 24 });
        expect(na.ports[0].id).toBe(plan.idMap.get('a-out'));
        expect(na.labels[0]).toMatchObject({ text: 'A', id: plan.idMap.get('a-l') });

        const c = s.getRecord('connectors', plan.createdIds[2])!;

        expect(c.source).toEqual({ kind: 'node', nodeId: na.id, portId: na.ports[0].id });
        expect(c.target).toEqual({ kind: 'node', nodeId: nb.id, portId: nb.ports[0].id });
        expect(c.waypoints).toEqual([{ x: 174, y: 49 }]);
        expect(c.labels[0].position).toEqual({ x: 29, y: 29 });
        expect(plan.selectedIds).toEqual(plan.createdIds.slice(0, 2));
        expect(plan.selectedIds).not.toContain(plan.createdIds[2]);
        expect(validateDiagramModel(s.getSnapshot()).ok).toBe(true);
    });

    it('allocates new IDs on every paste', () => {
        const s = store();
        const text = capture(['a']).text;
        const first = planDiagramPaste(s.getSnapshot(), text, target);

        if (first.ok) s.transact({ id: 'p1', origin: { kind: 'user' }, commands: first.commands });

        const second = planDiagramPaste(s.getSnapshot(), text, target);

        if (second.ok) s.transact({ id: 'p2', origin: { kind: 'user' }, commands: second.commands });

        expect(first.ok && second.ok && first.createdIds[0] !== second.createdIds[0]).toBe(true);
        expect(pastedNodes(s)).toHaveLength(5);
    });

    it('honours a custom offset and a destination page and layer', () => {
        const s = store();
        const plan = planDiagramPaste(s.getSnapshot(), capture(['a']).text, { pageId: 'page2', layerId: 'layer2', offset: { x: 10, y: -5 } });

        expect(plan.ok).toBe(true);

        if (!plan.ok) return;

        s.transact({ id: 'p', origin: { kind: 'user' }, commands: plan.commands });

        expect(s.getRecord('nodes', plan.createdIds[0])).toMatchObject({ pageId: 'page2', layerId: 'layer2', bounds: { x: 10, y: -5 } });
    });

    it('converts roots into the frame of a destination container', () => {
        const model = sample();

        model.nodes.push(node('box', 500, { bounds: { x: 500, y: 200, width: 400, height: 400 }, container: {} }));

        const s = store(model);
        const plan = planDiagramPaste(s.getSnapshot(), capture(['a'], model).text, { ...target, parentId: 'box', offset: { x: 0, y: 0 } });

        expect(plan.ok).toBe(true);

        if (!plan.ok) return;

        s.transact({ id: 'p', origin: { kind: 'user' }, commands: plan.commands });

        expect(s.getRecord('nodes', plan.createdIds[0])).toMatchObject({ parentId: 'box', bounds: { x: -500, y: -200 } });
    });

    it('keeps child coordinates local and remaps parents', () => {
        const model = sample();

        model.nodes.push(node('kid', 10, { parentId: 'a' }));

        const s = store(model);
        const plan = planDiagramPaste(s.getSnapshot(), capture(['a'], model).text, target);

        if (!plan.ok) throw new Error('plan');

        s.transact({ id: 'p', origin: { kind: 'user' }, commands: plan.commands });

        const parent = s.getRecord('nodes', plan.idMap.get('a')!)!;
        const kid = s.getRecord('nodes', plan.idMap.get('kid')!)!;

        expect(kid.parentId).toBe(parent.id);
        expect(kid.bounds.x).toBe(10);
        expect(plan.selectedIds).toEqual([parent.id]);
    });

    it('rejects an invalid destination without producing commands', () => {
        const s = store();
        const text = capture(['a']).text;

        for (const t of [
            { pageId: 'ghost', layerId: 'layer' },
            { pageId: 'page', layerId: 'ghost' },
            { pageId: 'page', layerId: 'layer2' },
            { ...target, parentId: 'ghost' },
            { ...target, offset: { x: NaN, y: 0 } }
        ]) {
            expect(planDiagramPaste(s.getSnapshot(), text, t).ok).toBe(false);
        }
    });

    it('rejects a frame as the destination container', () => {
        const model = sample();

        model.nodes.push(node('fr', 800, { frame: true }));

        expect(planDiagramPaste(model, capture(['a']).text, { ...target, parentId: 'fr' }).ok).toBe(false);
    });

    it('rejects unreadable input', () => {
        expect(planDiagramPaste(sample(), 'nonsense', target).ok).toBe(false);
        expect(planDiagramPaste(sample(), { format: 'x' } as never, target).ok).toBe(false);
    });

    describe('dangling ends', () => {
        const text = () => capture(['c1']).text;

        it('rejects the whole paste by default', () => {
            const plan = planDiagramPaste(sample(), text(), target);

            expect(plan.ok).toBe(false);
            expect(!plan.ok && plan.diagnostics[0].path).toBe('/document/connectors/0');
        });

        it('keeps the connector with its free points when allowed', () => {
            const plan = planDiagramPaste(sample(), text(), target, { dangling: 'allow' });

            expect(plan.ok && plan.commands).toHaveLength(1);

            if (plan.ok && plan.commands[0].kind === 'add' && plan.commands[0].collection === 'connectors') expect(plan.commands[0].record.source).toEqual({ kind: 'point', point: { x: 124, y: 49 } });
        });

        it('drops the connector when asked, keeping the rest', () => {
            const model = sample();
            const both = captureDiagramClipboard(model, ['a', 'b', 'c2']);

            if (!both.ok) throw new Error('capture');

            const plan = planDiagramPaste(model, both.text, target, { dangling: 'drop' });

            expect(plan.ok && plan.commands.map((c) => (c.kind === 'add' ? c.collection : ''))).toEqual(['nodes', 'nodes', 'connectors']);
            expect(plan.ok && plan.createdIds).toHaveLength(3);
        });
    });

    describe('provenance', () => {
        it('turns the active binding identity into clipboard provenance', () => {
            const model = sample();

            model.nodes[0] = { ...model.nodes[0], extensions: { primeuiData: { source: 'orders', key: 7 }, keep: 1 } };

            const plan = planDiagramPaste(model, capture(['a'], model).text, target);

            expect(plan.ok).toBe(true);

            if (plan.ok && plan.commands[0].kind === 'add' && plan.commands[0].collection === 'nodes') expect(plan.commands[0].record.extensions).toEqual({ keep: 1, primeuiClipboard: { binding: { source: 'orders', key: 7 } } });
        });

        it('remaps internal page links and keeps external ones as provenance', () => {
            const model = sample();

            model.nodes[0] = { ...model.nodes[0], link: { pageId: 'page', nodeId: 'b' } };
            model.nodes[1] = { ...model.nodes[1], link: { pageId: 'page2' } };

            const plan = planDiagramPaste(model, capture(['a', 'b'], model).text, target);

            if (!plan.ok) throw new Error('plan');

            const [a, b] = plan.commands.map((c) => (c.kind === 'add' && c.collection === 'nodes' ? c.record : undefined)) as DiagramNodeRecord[];

            expect(a.link).toEqual({ pageId: 'page', nodeId: plan.idMap.get('b') });
            expect(b.link).toBeUndefined();
            expect(b.extensions).toEqual({ primeuiClipboard: { link: { pageId: 'page2' } } });
        });
    });

    describe('notation', () => {
        const uml = (extra: Partial<DiagramNotationModule> = {}): DiagramNotationModule => ({
            id: 'uml',
            validate: () => [],
            remap: (envelope, ctx) => ({ ...envelope, data: { ref: ctx.ids.get(envelope.data['ref'] as string) ?? null, prepared: (ctx.preparation as number | undefined) ?? null, collection: ctx.collection } }),
            ...extra
        });
        const modelWithRef = () => {
            const model = sample();

            model.nodes[0] = { ...model.nodes[0], extensions: { primeuiNotation: { module: 'uml', version: 1, data: { ref: 'b' } } } };

            return model;
        };

        it('lets the owning module remap its references', () => {
            const model = modelWithRef();
            const text = captureDiagramClipboard(model, ['a', 'b'], { notationModules: [uml()] });

            if (!text.ok) throw new Error('capture');

            const plan = planDiagramPaste(model, text.text, target, { notationModules: [uml({ preparePaste: () => ({ data: 5 }) })] });

            if (!plan.ok || plan.commands[0].kind !== 'add' || plan.commands[0].collection !== 'nodes') throw new Error('plan');

            expect((plan.commands[0].record.extensions as any).primeuiNotation.data).toEqual({ ref: plan.idMap.get('b'), prepared: 5, collection: 'nodes' });
        });

        it('hands the paste context to preparePaste and applies label texts and the page envelope', () => {
            const model = modelWithRef();
            const text = captureDiagramClipboard(model, ['a'], { notationModules: [uml()] });
            let seen: any;

            if (!text.ok) throw new Error('capture');

            const plan = planDiagramPaste(model, text.text, target, {
                notationModules: [
                    uml({
                        preparePaste: (ctx) => {
                            seen = ctx;

                            return { page: { id: 'page', notation: { module: 'uml', version: 1, data: { n: ctx.ids.length } } }, labelTexts: [{ id: ctx.ids.find(([from]) => from === 'a-l')![1], text: 'derived' }] };
                        }
                    })
                ]
            });

            if (!plan.ok) throw new Error('plan');

            expect(seen.model).toBe(model);
            expect(seen.target).toEqual(target);
            expect(seen.destinations).toEqual([[plan.idMap.get('a'), target]]);
            expect(Object.isFrozen(seen.target)).toBe(true);
            expect(plan.commands.find((c) => c.kind === 'update')).toMatchObject({ collection: 'pages', id: 'page', changes: { extensions: { primeuiNotation: { data: { n: 3 } } } } });
            expect(plan.commands.find((c) => c.kind === 'add' && c.collection === 'nodes')).toMatchObject({ record: { labels: [{ text: 'derived' }] } });
        });

        it('keeps an envelope opaque and unresolved when its module is not installed', () => {
            const model = modelWithRef();
            const plan = planDiagramPaste(model, captureDiagramClipboard(model, ['a'], { notationModules: [uml()] }).ok ? (captureDiagramClipboard(model, ['a']) as any).text : '', target);

            if (!plan.ok || plan.commands[0].kind !== 'add' || plan.commands[0].collection !== 'nodes') throw new Error('plan');

            expect((plan.commands[0].record.extensions as any).primeuiNotation).toMatchObject({ module: 'uml', unresolved: true, data: { ref: 'b' } });
        });

        it('rejects a paste when a module throws or names a missing page', () => {
            const model = modelWithRef();
            const text = (captureDiagramClipboard(model, ['a']) as any).text;

            expect(
                planDiagramPaste(model, text, target, {
                    notationModules: [
                        uml({
                            preparePaste: () => {
                                throw new Error('boom');
                            }
                        })
                    ]
                }).ok
            ).toBe(false);
            expect(planDiagramPaste(model, text, target, { notationModules: [uml({ preparePaste: () => ({ page: { id: 'ghost', notation: { module: 'uml', version: 1, data: {} } } }) })] }).ok).toBe(false);
            expect(
                planDiagramPaste(captureDiagramClipboard(model, ['a'], { notationModules: [uml()] }).ok ? model : model, (captureDiagramClipboard(model, ['a'], { notationModules: [uml()] }) as any).text, target, {
                    notationModules: [
                        uml({
                            remap: () => {
                                throw new Error('boom');
                            }
                        })
                    ]
                }).ok
            ).toBe(false);
        });
    });
});

describe('planDiagramDuplicate', () => {
    it('copies in place, keeping parent and layer of every root', () => {
        const model = sample();

        model.nodes.push(node('box', 500, { bounds: { x: 500, y: 200, width: 400, height: 400 } }), node('inner', 20, { parentId: 'box' }));

        const s = store(model);
        const plan = planDiagramDuplicate(s.getSnapshot(), ['inner', 'a'], { offset: { x: 5, y: 5 } });

        if (!plan.ok) throw new Error(JSON.stringify(plan.diagnostics));

        expect(s.transact({ id: 'd', origin: { kind: 'user' }, commands: plan.commands }).status).toBe('committed');

        const inner = s.getRecord('nodes', plan.idMap.get('inner')!)!;
        const a = s.getRecord('nodes', plan.idMap.get('a')!)!;

        expect(inner).toMatchObject({ parentId: 'box', layerId: 'layer', bounds: { x: 25 } });
        expect(a.parentId).toBeUndefined();
        expect(a.bounds.x).toBe(5);
    });

    it('fails for an unusable selection', () => {
        expect(planDiagramDuplicate(sample(), []).ok).toBe(false);
    });
});

describe('createDiagramClipboardController', () => {
    const memory = () => {
        const log: string[] = [];
        let text = '';
        const transport: DiagramClipboardTransport = {
            write: async (t) => {
                log.push('write');
                text = t;
            },
            read: async () => {
                log.push('read');

                return text;
            }
        };

        return {
            transport,
            log,
            get text() {
                return text;
            },
            set text(v: string) {
                text = v;
            }
        };
    };
    const setup = (selection: string[] = ['a', 'b'], options: Record<string, unknown> = {}, mem = memory()) => {
        const s = store(sample(), options.store as never);
        const controller = createDiagramClipboardController({ store: s, pageId: 'page', getSelection: () => selection, transport: mem.transport, ...(options.controller as object) });

        return { s, controller, mem };
    };

    it('copies the selection through the transport and reports it', async () => {
        const { controller, mem } = setup();
        const state = await controller.run('copy');

        expect(state.status).toBe('copied');
        expect(JSON.parse(mem.text).selectedIds).toEqual(['a', 'b']);
    });

    it('pastes what the transport reads', async () => {
        const { s, controller } = setup();

        await controller.run('copy');

        const state = await controller.run('paste');

        expect(state.status).toBe('committed');
        expect(state.result?.createdIds).toHaveLength(3);
        expect(s.getOrder('nodes')).toHaveLength(5);
    });

    it('cuts only after the write succeeded, in one undoable step', async () => {
        const { s, controller, mem } = setup(['a']);
        const state = await controller.run('cut');

        expect(state.status).toBe('cut');
        expect(mem.text).not.toBe('');
        expect(s.getRecord('nodes', 'a')).toBeUndefined();
        expect(s.getOrder('connectors')).toEqual(['c2']);
        expect(s.historySize).toBe(1);
        s.undo('u');
        expect(s.getRecord('nodes', 'a')).toBeDefined();
    });

    it('does not delete on a failed write', async () => {
        const failing: DiagramClipboardTransport = { write: () => Promise.reject(new Error('denied')), read: () => Promise.resolve('') };
        const { s, controller } = setup(['a'], {}, { transport: failing } as never);
        const state = await controller.run('cut');

        expect(state.status).toBe('rejected');
        expect(JSON.stringify(state.diagnostics)).not.toContain('denied');
        expect(s.getRecord('nodes', 'a')).toBeDefined();
    });

    it('does not delete when the model changed during the write', async () => {
        const mem = memory();
        const { s, controller } = setup(['a'], {}, mem);

        mem.transport.write = async () => {
            s.transact({ id: 'x', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'b', changes: { rotation: 5 } }] });
        };

        const state = await controller.run('cut');

        expect(state.status).toBe('stale');
        expect(s.getRecord('nodes', 'a')).toBeDefined();
    });

    it('does not paste over newer work when the model changed during the read', async () => {
        const mem = memory();
        const { s, controller } = setup(['a'], {}, mem);

        await controller.run('copy');

        mem.transport.read = async () => {
            s.transact({ id: 'x', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'b', changes: { rotation: 5 } }] });

            return mem.text;
        };

        const state = await controller.run('paste');

        expect(state.status).toBe('stale');
        expect(s.getOrder('nodes')).toHaveLength(3);
    });

    it('reports a missing transport and never falls back silently', async () => {
        const s = store();
        const controller = createDiagramClipboardController({ store: s, pageId: 'page', getSelection: () => ['a'] });
        const state = await controller.run('copy');

        expect(state.status).toBe('rejected');
        expect(state.diagnostics[0].path).toBe('/transport');
        expect(controller.availability('copy').available).toBe(false);
        expect(controller.availability('copy', undefined, false).available).toBe(true);
        expect(controller.availability('duplicate').available).toBe(true);
    });

    it('accepts a transport per call and via configure', async () => {
        const s = store();
        const mem = memory();
        const controller = createDiagramClipboardController({ store: s, pageId: 'page', getSelection: () => ['a'] });

        expect((await controller.run('copy', mem.transport)).status).toBe('copied');

        controller.configure(mem.transport);

        expect((await controller.run('copy')).status).toBe('copied');

        controller.configure(undefined);

        expect((await controller.run('copy')).status).toBe('rejected');
    });

    it('captures and pastes text synchronously without a transport', () => {
        const s = store();
        const controller = createDiagramClipboardController({ store: s, pageId: 'page' });
        const captured = controller.capture(['a']);

        if (!captured.ok) throw new Error('capture');

        const result = controller.pasteText(captured.text, { pageId: 'page', layerId: 'layer', offset: { x: 1, y: 1 } });

        expect(result.status).toBe('committed');
        expect(result.createdIds).toHaveLength(1);
        expect(controller.getSnapshot().status).toBe('committed');
        expect(controller.pasteText('garbage').status).toBe('rejected');
        expect(controller.capture([]).ok).toBe(false);
    });

    it('pastes onto the first visible, unlocked layer of its page by default', () => {
        const model = sample();

        model.layers.splice(0, 0, { id: 'hidden', pageId: 'page', name: 'Hidden', visible: false }, { id: 'locked', pageId: 'page', name: 'Locked', locked: true });

        const s = store(model);
        const controller = createDiagramClipboardController({ store: s, pageId: 'page' });
        const captured = controller.capture(['a']);

        if (!captured.ok) throw new Error('capture');

        const result = controller.pasteText(captured.text);

        expect(s.getRecord('nodes', result.createdIds![0])!.layerId).toBe('layer');
    });

    it('duplicates locally with no transport and an optional offset', () => {
        const mem = memory();
        const { s, controller } = setup(['a'], {}, mem);
        const result = controller.duplicate(undefined, { x: 7, y: 0 });

        expect(result.status).toBe('committed');
        expect(s.getRecord('nodes', result.createdIds![0])!.bounds.x).toBe(7);
        expect(mem.log).toEqual([]);
        expect(controller.duplicate([]).status).toBe('rejected');
    });

    it('leaves a pending proposal to the host and reports pending', () => {
        const s = store(sample(), { mode: 'controlled' });
        const controller = createDiagramClipboardController({ store: s, pageId: 'page' });
        const captured = controller.capture(['a']);

        if (!captured.ok) throw new Error('capture');

        expect(controller.pasteText(captured.text).status).toBe('pending');
        expect(controller.getSnapshot().status).toBe('pending');
        expect(controller.pasteText(captured.text).diagnostics[0].code).toBe('busy');
        expect(controller.availability('paste', undefined, false).available).toBe(false);
    });

    it('blocks paste, cut and duplicate while a preview is active', () => {
        const { s, controller } = setup();

        s.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0 });

        expect(controller.duplicate().status).toBe('rejected');
        expect(controller.availability('cut').diagnostics.some((d) => d.code === 'busy')).toBe(true);
        expect(controller.availability('copy').available).toBe(true);
    });

    it('checks availability against the selection', () => {
        const { controller } = setup([]);

        expect(controller.availability('copy').available).toBe(false);
        expect(controller.availability('copy', ['ghost']).available).toBe(false);
        expect(controller.availability('copy', ['a']).available).toBe(true);
        expect(controller.availability('paste').available).toBe(true);
    });

    it('cancels an operation in flight and ignores its late answer', async () => {
        let release!: () => void;
        const slow: DiagramClipboardTransport = {
            write: () => new Promise<void>((resolve) => (release = resolve)),
            read: () => Promise.resolve('')
        };
        const { s, controller } = setup(['a'], {}, { transport: slow } as never);
        const seen: string[] = [];

        controller.subscribe((st) => seen.push(st.status));

        const running = controller.run('cut');

        expect(controller.getSnapshot().status).toBe('writing');
        controller.cancel();
        release();
        await running;

        expect(controller.getSnapshot().status).toBe('cancelled');
        expect(s.getRecord('nodes', 'a')).toBeDefined();
        expect(seen).toEqual(['writing', 'cancelled']);
    });

    it('can cancel as stale and stops after dispose', async () => {
        const { controller } = setup();
        const unsubscribe = controller.subscribe(() => undefined);

        expect(unsubscribe()).toBe(true);

        controller.dispose();

        expect(controller.getSnapshot().status).toBe('disposed');
        expect(controller.pasteText('x').status).toBe('rejected');
        expect((await controller.run('copy')).status).toBe('disposed');
    });
});
