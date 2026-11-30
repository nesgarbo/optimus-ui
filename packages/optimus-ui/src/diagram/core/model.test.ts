import { describe, expect, it } from 'vitest';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { createDiagramModel, DIAGRAM_MODEL_LIMITS, DIAGRAM_SCHEMA_VERSION, deserializeDiagramModel, serializeDiagramModel, validateDiagramModel } from './model';

const node = (id: string, x = 0, extra: Record<string, unknown> = {}) => ({ id, pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x, y: 0, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });

const sample = (): any => ({
    schemaVersion: 1,
    id: 'doc',
    pages: [{ id: 'page', name: 'Page' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [node('a'), node('b', 200)],
    connectors: [{ id: 'c1', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: 'a' }, target: { kind: 'node', nodeId: 'b' }, waypoints: [], labels: [] }]
});

const codes = (model: unknown) => {
    const r = validateDiagramModel(model);

    return r.ok ? [] : r.diagnostics.map((d) => `${d.code}@${d.path}`);
};

describe('validateDiagramModel', () => {
    it('accepts a minimal valid model and returns a detached copy', () => {
        const input = sample();
        const r = validateDiagramModel(input);

        expect(r.ok).toBe(true);

        if (r.ok) {
            expect(r.value).toEqual(input);
            expect(r.value).not.toBe(input);
            expect(r.value.nodes[0]).not.toBe(input.nodes[0]);
        }
    });

    it('accepts every optional field', () => {
        const model = sample();

        model.data = { a: [1, { b: null }] };
        model.extensions = { x: true };
        model.layers[0].visible = false;
        model.layers[0].locked = true;
        model.nodes[0] = node('a', 0, {
            ports: [
                { id: 'p1', position: { x: 10, y: 5 }, mode: 'fixed', direction: 'in', connectionType: 't', capacity: 2, data: { k: 1 } },
                { id: 'p2', position: { x: 0.5, y: 1 }, mode: 'dynamic', direction: 'both' }
            ],
            labels: [{ id: 'l1', text: 'hi', position: { x: 1, y: 2 }, stacking: 'owner', layout: 'centered-inside', align: 'center', verticalAlign: 'middle', rotation: 15, font: { family: 'x', size: 12, weight: 700, color: '#fff' } }],
            container: { sizing: 'children', padding: 4, layout: 'row', gap: 2 },
            frame: undefined,
            link: { pageId: 'page', nodeId: 'b' },
            attachment: { nodeId: 'b', side: 'top', offset: 3 }
        });
        model.connectors[0] = {
            ...model.connectors[0],
            source: { kind: 'node', nodeId: 'a', portId: 'p1' },
            target: { kind: 'point', point: { x: 5, y: 5 } },
            waypoints: [{ x: 1, y: 1 }],
            controls: { control1: { x: 0, y: 0 }, control2: { x: 1, y: 1 } },
            strokeDash: [0, 6],
            lineCap: 'round',
            midpointAdornment: { outline: [{ x: 0, y: 0 }], strokes: [[{ x: 0, y: 0 }]], fill: 'muted' },
            sourceDecorator: { kind: 'arrow', size: 8 },
            targetDecorator: { kind: 'crow-foot', size: 8, cardinality: '1..n' },
            labels: [{ id: 'cl', text: 't', position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: 2, rotate: 'tangent' } }]
        };

        expect(codes(model)).toEqual([]);
    });

    it('rejects non-objects and missing schema versions', () => {
        expect(codes(null)).toEqual(['invalid-schema@']);
        expect(codes([])).toEqual(['invalid-schema@']);
        expect(codes({})).toEqual(['invalid-schema@/schemaVersion']);
    });

    it('rejects unsupported versions', () => {
        expect(codes({ ...sample(), schemaVersion: 2 })).toEqual(['unsupported-version@/schemaVersion']);
        expect(codes({ ...sample(), schemaVersion: '1' })).toEqual(['unsupported-version@/schemaVersion']);
    });

    it('reports missing required properties by pointer', () => {
        const model = sample();

        delete model.pages;
        delete model.nodes[0].bounds;

        expect(codes(model)).toEqual(expect.arrayContaining(['invalid-schema@/pages', 'invalid-schema@/nodes/0/bounds']));
    });

    it('rejects unknown properties without echoing them', () => {
        const model = sample();

        model.nodes[0].secretKey123 = 1;

        const r = validateDiagramModel(model);

        expect(r.ok).toBe(false);
        expect(JSON.stringify(r)).not.toContain('secretKey123');
    });

    describe('ids', () => {
        it('rejects invalid IDs at every level', () => {
            const model = sample();

            model.nodes[0].id = 'bad id';
            model.pages[0].id = '';

            expect(codes(model)).toEqual(expect.arrayContaining(['invalid-id@/nodes/0/id', 'invalid-id@/pages/0/id']));
        });

        it('requires IDs to be unique across all records, ports and labels', () => {
            const model = sample();

            model.nodes[1].id = 'a';

            expect(codes(model)).toContain('duplicate-id@/nodes/1/id');

            const ports = sample();

            ports.nodes[1].ports = [{ id: 'a', position: { x: 0, y: 0 } }];

            expect(codes(ports)).toContain('duplicate-id@/nodes/1/ports/0/id');

            const labels = sample();

            labels.nodes[1].labels = [{ id: 'a', text: '', position: { x: 0, y: 0 } }];

            expect(codes(labels)).toContain('duplicate-id@/nodes/1/labels/0/id');

            const connectorLabels = sample();

            connectorLabels.connectors[0].labels = [{ id: 'a', text: '', position: { x: 0, y: 0 } }];

            expect(codes(connectorLabels)).toContain('duplicate-id@/connectors/0/labels/0/id');
        });

        it('forbids a page and a layer with the same ID', () => {
            const model = sample();

            model.layers[0].id = 'page';
            model.nodes.forEach((n: any) => (n.layerId = 'page'));
            model.connectors[0].layerId = 'page';

            expect(codes(model)).toContain('duplicate-id@/layers/0/id');
        });
    });

    describe('geometry', () => {
        it('requires finite numbers and positive sizes', () => {
            const model = sample();

            model.nodes[0].bounds.width = 0;
            model.nodes[0].bounds.height = -1;
            model.nodes[1].bounds.x = Infinity;
            model.nodes[1].rotation = NaN;

            expect(codes(model)).toEqual(['invalid-geometry@/nodes/0/bounds/width', 'invalid-geometry@/nodes/0/bounds/height', 'invalid-geometry@/nodes/1/bounds/x', 'invalid-geometry@/nodes/1/rotation']);
        });

        it('rejects wrong types as schema errors', () => {
            const model = sample();

            model.nodes[0].bounds.x = '1';

            expect(codes(model)).toEqual(['invalid-schema@/nodes/0/bounds/x']);
        });

        it('checks waypoints, controls and free endpoint points', () => {
            const model = sample();

            model.connectors[0].waypoints = [{ x: 1, y: NaN }];
            model.connectors[0].controls = { control1: { x: 0, y: 0 }, control2: { x: Infinity, y: 0 } };
            model.connectors[0].target = { kind: 'point', point: { x: NaN, y: 0 } };

            expect(codes(model).sort()).toEqual(['invalid-geometry@/connectors/0/controls/control2/x', 'invalid-geometry@/connectors/0/target/point/x', 'invalid-geometry@/connectors/0/waypoints/0/y']);
        });

        it('keeps dynamic port positions within 0-1', () => {
            const model = sample();

            model.nodes[0].ports = [{ id: 'p', position: { x: 2, y: 0 }, mode: 'dynamic' }];

            expect(codes(model)).toEqual(['invalid-geometry@/nodes/0/ports/0/position']);
        });
    });

    describe('references', () => {
        it('checks page, layer and layer ownership', () => {
            const model = sample();

            model.nodes[0].pageId = 'nope';
            model.nodes[1].layerId = 'nope';
            model.layers.push({ id: 'l2', pageId: 'nope', name: 'x' });

            expect(codes(model)).toEqual(expect.arrayContaining(['invalid-reference@/layers/1/pageId', 'invalid-reference@/nodes/0/pageId', 'invalid-reference@/nodes/1/layerId']));
        });

        it('requires the layer to belong to the page of the record', () => {
            const model = sample();

            model.pages.push({ id: 'p2', name: 'Two' });
            model.layers.push({ id: 'l2', pageId: 'p2', name: 'Other' });
            model.nodes[0].layerId = 'l2';

            expect(codes(model)).toEqual(['invalid-reference@/nodes/0/layerId']);
        });

        it('validates parents, self parents, frames and cycles', () => {
            const missing = sample();

            missing.nodes[0].parentId = 'ghost';

            expect(codes(missing)).toEqual(['invalid-reference@/nodes/0/parentId']);

            const self = sample();

            self.nodes[0].parentId = 'a';

            expect(codes(self)).toContain('ownership-cycle@/nodes/0/parentId');

            const cycle = sample();

            cycle.nodes[0].parentId = 'b';
            cycle.nodes[1].parentId = 'a';

            expect(codes(cycle)).toEqual(expect.arrayContaining(['ownership-cycle@/nodes/0/parentId', 'ownership-cycle@/nodes/1/parentId']));

            const frame = sample();

            frame.nodes[1].frame = true;
            frame.nodes[0].parentId = 'b';
            frame.connectors = [];

            expect(codes(frame)).toEqual(['invalid-reference@/nodes/0/parentId']);
        });

        it('accepts a valid parent chain, also for connectors', () => {
            const model = sample();

            model.nodes[0].parentId = 'b';
            model.connectors[0].parentId = 'b';

            expect(codes(model)).toEqual([]);
        });

        it('checks connector endpoints and ports', () => {
            const model = sample();

            model.connectors[0].source = { kind: 'node', nodeId: 'ghost' };
            model.connectors[0].target = { kind: 'node', nodeId: 'b', portId: 'nope' };

            expect(codes(model)).toEqual(['invalid-reference@/connectors/0/source/nodeId', 'invalid-reference@/connectors/0/target/portId']);
        });

        it('keeps connectors on the page of their endpoints and off frames', () => {
            const model = sample();

            model.pages.push({ id: 'p2', name: 'Two' });
            model.layers.push({ id: 'l2', pageId: 'p2', name: 'Other' });
            model.nodes.push({ ...node('far'), pageId: 'p2', layerId: 'l2' });
            model.connectors[0].target = { kind: 'node', nodeId: 'far' };
            model.nodes[0].frame = true;

            expect(codes(model)).toEqual(['invalid-reference@/connectors/0/source/nodeId', 'invalid-reference@/connectors/0/target/nodeId']);
        });

        it('validates attachments', () => {
            const model = sample();

            model.nodes[0].attachment = { nodeId: 'a', side: 'top', offset: 0 };
            model.nodes[1].attachment = { nodeId: 'ghost', side: 'left', offset: 0 };

            expect(codes(model)).toEqual(['ownership-cycle@/nodes/0/attachment/nodeId', 'invalid-reference@/nodes/1/attachment/nodeId']);

            const loop = sample();

            loop.nodes[0].attachment = { nodeId: 'b', side: 'top', offset: 0 };
            loop.nodes[1].attachment = { nodeId: 'a', side: 'top', offset: 0 };

            expect(codes(loop)).toContain('ownership-cycle@/nodes/0/attachment/nodeId');
        });

        it('validates page links', () => {
            const model = sample();

            model.nodes[0].link = { pageId: 'ghost' };
            model.nodes[1].link = { pageId: 'page', nodeId: 'ghost' };

            expect(codes(model)).toEqual(['invalid-reference@/nodes/0/link/pageId', 'invalid-reference@/nodes/1/link/nodeId']);
        });
    });

    describe('connector styling', () => {
        const withDash = (strokeDash: unknown) => {
            const model = sample();

            model.connectors[0].strokeDash = strokeDash;

            return codes(model);
        };

        it('accepts 1-8 lengths from 0 to 64 with one positive', () => {
            expect(withDash([4])).toEqual([]);
            expect(withDash([0, 6])).toEqual([]);
            expect(withDash([64, 0, 1, 2, 3, 4, 5, 6])).toEqual([]);
        });

        it('rejects bad dash patterns', () => {
            expect(withDash([])).toHaveLength(1);
            expect(withDash([1, 2, 3, 4, 5, 6, 7, 8, 9])).toHaveLength(1);
            expect(withDash([0, 0])).toHaveLength(1);
            expect(withDash([-1, 2])).toHaveLength(1);
            expect(withDash([65])).toHaveLength(1);
            expect(withDash([NaN])).toHaveLength(2);
            expect(withDash('4')).toHaveLength(1);
        });

        it('validates line caps and decorators', () => {
            const model = sample();

            model.connectors[0].lineCap = 'pointy';
            model.connectors[0].sourceDecorator = { kind: 'star', size: 8 };
            model.connectors[0].targetDecorator = { kind: 'arrow', size: 0 };

            expect(codes(model)).toEqual(['invalid-schema@/connectors/0/lineCap', 'invalid-schema@/connectors/0/sourceDecorator/kind', 'invalid-schema@/connectors/0/targetDecorator/size']);
        });

        it('keeps the label placement rules per owner', () => {
            const model = sample();

            model.nodes[0].labels = [{ id: 'l1', text: '', position: { x: 0, y: 0 }, path: { fraction: 0.5 } }];
            model.connectors[0].labels = [{ id: 'l2', text: '', position: { x: 0, y: 0 }, layout: 'centered-inside' }];

            expect(codes(model)).toEqual(['invalid-schema@/nodes/0/labels/0', 'invalid-schema@/connectors/0/labels/0']);

            const fraction = sample();

            fraction.connectors[0].labels = [{ id: 'l', text: '', position: { x: 0, y: 0 }, path: { fraction: 2 } }];

            expect(codes(fraction)).toEqual(['invalid-schema@/connectors/0/labels/0/path/fraction']);
        });

        it('requires font colors to be #RGB or #RRGGBB', () => {
            const model = sample();

            model.nodes[0].labels = [{ id: 'l', text: '', position: { x: 0, y: 0 }, font: { color: 'red' } }];

            expect(codes(model)).toEqual(['invalid-schema@/nodes/0/labels/0/font/color']);
        });
    });

    describe('JSON safety and limits', () => {
        const withData = (data: unknown) => {
            const model = sample();

            model.nodes[0].data = data;

            return codes(model);
        };

        it('accepts inert JSON in data and extensions', () => {
            expect(withData({ a: [1, 'x', null, true, { b: 2 }] })).toEqual([]);
        });

        it('rejects functions, undefined, non-finite numbers, class instances and symbols', () => {
            expect(withData({ f: () => 1 })).toEqual(['invalid-schema@/nodes/0/data/f']);
            expect(withData({ u: undefined })).toEqual(['invalid-schema@/nodes/0/data/u']);
            expect(withData({ n: NaN })).toEqual(['invalid-schema@/nodes/0/data/n']);
            expect(withData({ d: new Date() })).toEqual(['invalid-schema@/nodes/0/data/d']);
            expect(withData({ s: Symbol('x') })).toEqual(['invalid-schema@/nodes/0/data/s']);
            expect(withData([1])).toEqual(['invalid-schema@/nodes/0/data']);
        });

        it('rejects cycles', () => {
            const cyclic: any = { a: {} };

            cyclic.a.self = cyclic;

            expect(withData(cyclic)).toEqual(['invalid-schema@/nodes/0/data/a/self']);
        });

        it('rejects a __proto__ key', () => {
            expect(withData(JSON.parse('{"__proto__": {"x": 1}}'))).toEqual(['invalid-schema@/nodes/0/data']);
        });

        it('limits nesting depth', () => {
            let deep: any = {};
            const root = deep;

            for (let i = 0; i < DIAGRAM_MODEL_LIMITS.depth + 2; i++) deep = deep.n = {};

            expect(withData(root).some((c) => c.startsWith('resource-limit'))).toBe(true);
        });

        it('limits the number of visited values', () => {
            const big: Record<string, number> = {};

            for (let i = 0; i < 1000; i++) big[`k${i}`] = i;

            const model = sample();

            model.data = {};

            for (let i = 0; i < 1100; i++) model.data[`b${i}`] = big;

            const r = validateDiagramModel(model);

            expect(r.ok).toBe(false);

            if (!r.ok) expect(r.diagnostics.some((d) => d.code === 'resource-limit')).toBe(true);
        });

        it('never echoes model values in diagnostics', () => {
            const model = sample();

            model.nodes[0].id = 'SECRET value!';
            model.nodes[0].type = 42;
            model.nodes[1].data = { token: Symbol('SECRET2') };
            model.connectors[0].lineCap = 'SECRET3';

            const text = JSON.stringify(validateDiagramModel(model));

            expect(text).not.toContain('SECRET');
        });

        it('escapes JSON Pointer tokens in paths', () => {
            expect(withData({ 'a/b~c': NaN })).toEqual(['invalid-schema@/nodes/0/data/a~1b~0c']);
        });
    });
});

describe('createDiagramModel', () => {
    it('assigns the schema version and validates', () => {
        const { schemaVersion: _version, ...parts } = sample();
        const r = createDiagramModel(parts);

        expect(r.ok && r.value.schemaVersion).toBe(DIAGRAM_SCHEMA_VERSION);
        expect(createDiagramModel({ ...parts, pages: [] } as any).ok).toBe(false);
    });
});

describe('serialization', () => {
    it('round-trips through JSON text', () => {
        const model = sample() as DiagramModel;
        const text = serializeDiagramModel(model);

        expect(text.ok).toBe(true);

        if (text.ok) {
            const back = deserializeDiagramModel(text.value);

            expect(back.ok && back.value).toEqual(model);
        }
    });

    it('does not serialize an invalid model', () => {
        const model = sample();

        model.nodes[0].bounds.width = 0;

        expect(serializeDiagramModel(model).ok).toBe(false);
    });

    it('reports invalid JSON', () => {
        const r = deserializeDiagramModel('{ nope');

        expect(r.ok).toBe(false);

        if (!r.ok) expect(r.diagnostics[0]).toMatchObject({ code: 'invalid-json', path: '' });
    });

    it('rejects oversized text and non-text', () => {
        const big = deserializeDiagramModel(' '.repeat(DIAGRAM_MODEL_LIMITS.textLength + 1));

        expect(big.ok === false && big.diagnostics[0].code).toBe('resource-limit');
        expect(deserializeDiagramModel(5 as unknown as string).ok).toBe(false);
    });

    it('validates what it parses', () => {
        expect(deserializeDiagramModel(JSON.stringify({ ...sample(), schemaVersion: 3 })).ok).toBe(false);
    });
});
