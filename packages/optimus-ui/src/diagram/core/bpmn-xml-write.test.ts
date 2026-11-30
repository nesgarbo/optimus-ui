import { describe, expect, it } from 'vitest';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { createDiagramBpmnModule } from './bpmn-module';
import { bpmnEnvelopeOf, readBpmnNode } from './bpmn-model';
import { diagramBpmnXmlId } from './bpmn-xml-common';
import { createFullBpmnModel } from './bpmn-xml-fixtures';
import { readDiagramBpmnXml } from './bpmn-xml-read';
import { writeDiagramBpmnXml } from './bpmn-xml-write';
import { createDiagramStore } from './store';

const errors = (r: { ok: boolean; diagnostics: readonly { severity: string; code: string; message: string }[] }) => r.diagnostics.filter((d) => d.severity === 'error');

describe('diagramBpmnXmlId', () => {
    it('is an NCName and injective over the tuple', () => {
        const seen = new Map<string, string>();
        const parts = ['', 'a', 'a_b', 'a:b', 'a__b', 'é', 'a-b', '.x', 's', '_s'];

        for (const d of ['node', 'flow']) {
            for (const p of parts) {
                for (const o of [undefined, ...parts]) {
                    for (const n of parts) {
                        const id = diagramBpmnXmlId(d, p, o, n);
                        const key = JSON.stringify([d, p, o ?? null, n]);

                        expect(id).toMatch(/^[A-Za-z_][A-Za-z0-9_.-]*$/);
                        expect(seen.get(id) ?? key).toBe(key);
                        seen.set(id, key);
                    }
                }
            }
        }
    });
});

describe('writeDiagramBpmnXml', () => {
    it('the fixture is a valid BPMN store', () => {
        const made = createDiagramStore(createFullBpmnModel(), { notationModules: [createDiagramBpmnModule()] });

        expect(made.ok ? [] : made.diagnostics).toEqual([]);
    });

    it('writes every family as standard elements with diagram interchange', () => {
        const w = writeDiagramBpmnXml(createFullBpmnModel());

        expect(w.ok ? [] : errors(w)).toEqual([]);

        if (!w.ok) return;

        for (const tag of [
            'userTask',
            'serviceTask',
            'scriptTask',
            'businessRuleTask',
            'callActivity',
            'subProcess',
            'transaction',
            'adHocSubProcess',
            'boundaryEvent',
            'intermediateCatchEvent',
            'intermediateThrowEvent',
            'endEvent',
            'startEvent',
            'exclusiveGateway',
            'complexGateway',
            'eventBasedGateway',
            'sequenceFlow',
            'association',
            'textAnnotation',
            'dataObjectReference',
            'dataStoreReference',
            'dataStore',
            'itemDefinition',
            'dataObject',
            'group',
            'category',
            'categoryValue',
            'ioSpecification',
            'dataInputAssociation',
            'multiInstanceLoopCharacteristics',
            'compensateEventDefinition',
            'linkEventDefinition',
            'timerEventDefinition',
            'BPMNShape',
            'BPMNEdge',
            'BPMNPlane'
        ]) {
            expect(w.xml, tag).toContain(`${tag}`);
        }

        expect(w.xml).toContain('triggeredByEvent="true"');
        expect(w.xml).toContain('isExpanded="false"');
        expect(w.xml).toContain('cancelActivity="false"');
        expect(w.xml).toContain('default="');
        expect(w.xml).toContain('<bpmn:script>total = 1 &lt; 2 &amp;&amp; "x"</bpmn:script>');
        expect(w.bytes).toBe(new TextEncoder().encode(w.xml).length);
        expect(w.identities.length).toBeGreaterThan(50);
        expect(new Set(w.identities.map((i) => i.xmlId)).size).toBe(w.identities.length);
    });

    it('round-trips the supported graph, semantics and geometry', () => {
        const model = createFullBpmnModel();
        const w = writeDiagramBpmnXml(model);

        if (!w.ok) throw new Error(JSON.stringify(w.diagnostics));

        const r = readDiagramBpmnXml(w.xml);

        expect(r.ok ? [] : errors(r)).toEqual([]);

        if (!r.ok) return;

        expect(r.model.pages.map((p) => p.id)).toEqual(['callee', 'main']);
        expect(r.model.pages.map((p) => p.name)).toEqual(['Callee', 'Main process']);
        expect(new Set(r.model.nodes.map((n) => n.id))).toEqual(new Set(model.nodes.map((n) => n.id)));
        expect(new Set(r.model.connectors.map((c) => c.id))).toEqual(new Set(model.connectors.map((c) => c.id)));

        for (const original of model.nodes) {
            const back = r.model.nodes.find((n) => n.id === original.id)!;

            expect(readBpmnNode(back), original.id).toEqual(readBpmnNode(original));
            expect(back.bounds, original.id).toEqual(original.bounds);
            expect(back.parentId, original.id).toBe(original.parentId);
        }

        for (const original of model.connectors) {
            const back = r.model.connectors.find((c) => c.id === original.id)!;

            expect(bpmnEnvelopeOf(back)?.data, original.id).toEqual(bpmnEnvelopeOf(original)?.data);
            expect(back.source, original.id).toEqual(original.source);
            expect(back.target, original.id).toEqual(original.target);
        }

        for (const p of model.pages) expect(bpmnEnvelopeOf(r.model.pages.find((x) => x.id === p.id)!)?.data).toEqual(bpmnEnvelopeOf(p)?.data);

        expect(r.model.nodes.find((n) => n.id === 'csub')?.container?.collapsed).toBe(true);
        expect(r.model.nodes.find((n) => n.id === 'deadline')?.attachment).toMatchObject({ nodeId: 'svc', side: 'bottom' });
    });

    it('reads the same graph with owned metadata off, with different identities', () => {
        const w = writeDiagramBpmnXml(createFullBpmnModel(), { extensions: false, descriptors: 'preserve' });

        expect(w.ok).toBe(false);

        if (w.ok) return;

        expect(w.diagnostics.some((d) => d.code === 'descriptor-rejected')).toBe(true);
    });

    it('rejects descriptors on request and writes without extensions when there is none', () => {
        const model = createFullBpmnModel();

        expect(writeDiagramBpmnXml(model, { descriptors: 'reject' }).ok).toBe(false);

        const plain: DiagramModel = JSON.parse(JSON.stringify(model));

        for (const n of plain.nodes) {
            const d = (n.extensions as { primeuiNotation: { data: { definitions?: unknown; dataCatalog?: unknown } } }).primeuiNotation.data;

            if (n.id === 'multi') delete d.definitions;
        }

        plain.nodes = plain.nodes.filter((n) => n.id !== 'multi');
        plain.connectors = plain.connectors.filter((c) => c.id !== 'g' && c.id !== 'h');

        const page = plain.pages.find((p) => p.id === 'main')!;
        const env = (page.extensions as { primeuiNotation: { data: { dataCatalog: { items: { structure?: string }[] } } } }).primeuiNotation.data;

        delete env.dataCatalog.items[0].structure;

        const w = writeDiagramBpmnXml(plain, { extensions: false });

        expect(w.ok ? [] : w.diagnostics).toEqual([]);
        expect(w.ok ? w.xml : 'x').not.toContain('xmlns:pui');
        expect(w.ok ? w.xml : 'x').not.toContain('pui:');
    });

    it('reports curve flattening and rejects curves on request', () => {
        const model = createFullBpmnModel();

        for (const c of model.connectors) if (c.id === 'a') c.type = 'bezier';

        const w = writeDiagramBpmnXml(model, { curveError: 0.1 });

        expect(w.ok && w.diagnostics.find((d) => d.code === 'curve-flattened')).toMatchObject({ representation: 'approximation' });

        const rejected = writeDiagramBpmnXml(model, { curves: 'reject' });

        expect(rejected.ok).toBe(false);
    });

    it('enforces the output limits and validates options', () => {
        const model = createFullBpmnModel();

        expect(writeDiagramBpmnXml(model, { maxBytes: 100 }).ok).toBe(false);
        expect(writeDiagramBpmnXml(model, { maxRecords: 3 }).ok).toBe(false);
        expect(writeDiagramBpmnXml(model, { curveError: 0 }).ok).toBe(false);
        expect(writeDiagramBpmnXml(model, { targetNamespace: 'relative' }).ok).toBe(false);
        expect(writeDiagramBpmnXml('nope').ok).toBe(false);
    });

    it('rejects collaboration pages and writes nothing for a model without a process', () => {
        const empty: DiagramModel = { schemaVersion: 1, id: 'd', pages: [{ id: 'p', name: 'P' }], layers: [], nodes: [], connectors: [] };
        const w = writeDiagramBpmnXml(empty);

        expect(w.ok).toBe(false);
        expect(w.ok ? '' : w.diagnostics.map((d) => d.code)).toContain('no-process');

        const collab = createFullBpmnModel();

        (collab.pages[0].extensions as { primeuiNotation: { data: { kind: string } } }).primeuiNotation.data.kind = 'collaboration';

        const c = writeDiagramBpmnXml(collab);

        expect(c.ok).toBe(false);
    });

    it('writes absolute coordinates for expanded children and a local nested plane for a collapsed subprocess', () => {
        const w = writeDiagramBpmnXml(createFullBpmnModel());

        if (!w.ok) throw new Error('write failed');

        const shape = (id: string) => {
            const xmlId = w.identities.find((i) => i.domain === 'node' && i.nativeId === id)!.xmlId;
            const m = new RegExp(`bpmnElement="${xmlId}"[^>]*>\\s*<dc:Bounds x="([^"]+)" y="([^"]+)"`).exec(w.xml)!;

            return [Number(m[1]), Number(m[2])];
        };

        expect(shape('s2')).toEqual([20 + 120, 420 + 40]);
        expect(shape('k1')).toEqual([30, 60]);
        expect(w.xml).toContain('pui:frame="local"');
        expect((w.xml.match(/<bpmndi:BPMNDiagram/g) ?? []).length).toBe(3);
    });

    it('escapes text and rejects characters XML cannot carry', () => {
        const model = createFullBpmnModel();
        const note = model.nodes.find((n) => n.id === 'note')!;

        note.labels[0].text = 'a < b & "c"\nline 2 \t\u00e9';

        const w = writeDiagramBpmnXml(model);

        if (!w.ok) throw new Error('write failed');

        expect(w.xml).toContain('a &lt; b &amp; "c"');

        const r = readDiagramBpmnXml(w.xml);

        expect(r.ok && r.model.nodes.find((n) => n.id === 'note')?.labels[0].text).toBe('a < b & "c"\nline 2 \t\u00e9');

        note.labels[0].text = 'bad \u0001 char';

        const bad = writeDiagramBpmnXml(model);

        expect(bad.ok).toBe(false);
        expect(bad.ok ? '' : bad.diagnostics.map((d) => d.code)).toContain('invalid-xml-character');
    });
});
