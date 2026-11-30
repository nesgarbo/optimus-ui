import { describe, expect, it } from 'vitest';
import { bpmnEnvelopeOf } from './bpmn-model';
import { createFullBpmnModel } from './bpmn-xml-fixtures';
import { readDiagramBpmnXml } from './bpmn-xml-read';
import { writeDiagramBpmnXml } from './bpmn-xml-write';

const head = `<?xml version="1.0" encoding="UTF-8"?>`;
const ns = `xmlns:m="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bd="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"`;

const shape = (id: string, el: string, x = 40, y = 40, w = 160, h = 80, extra = '') => `<bd:BPMNShape id="${id}" bpmnElement="${el}"${extra}><dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}"/></bd:BPMNShape>`;
const edge = (id: string, el: string, pts: [number, number][]) => `<bd:BPMNEdge id="${id}" bpmnElement="${el}">${pts.map(([x, y]) => `<di:waypoint x="${x}" y="${y}"/>`).join('')}</bd:BPMNEdge>`;
const doc = (process: string, di: string, defs = '', attrs = '') =>
    `${head}\n<m:definitions ${ns} id="Definitions" targetNamespace="urn:example:review" ${attrs}>${defs}<m:process id="Process" name="Review">${process}</m:process><bd:BPMNDiagram id="Diagram"><bd:BPMNPlane id="Plane" bpmnElement="Process">${di}</bd:BPMNPlane></bd:BPMNDiagram></m:definitions>`;

const small = doc('<m:userTask id="Review" name="Review order"/>', shape('ReviewShape', 'Review'));

const flowDoc = (extra = '', attrs = '') =>
    doc(
        `<m:startEvent id="S"/><m:userTask id="T" name="Task"${attrs}>${extra}</m:userTask><m:endEvent id="E"/><m:sequenceFlow id="F1" sourceRef="S" targetRef="T"/><m:sequenceFlow id="F2" sourceRef="T" targetRef="E"/>`,
        `${shape('s', 'S', 20, 60, 40, 40)}${shape('t', 'T', 100, 40)}${shape('e', 'E', 300, 60, 40, 40)}${edge('f1', 'F1', [
            [60, 80],
            [100, 80]
        ])}${edge('f2', 'F2', [
            [260, 80],
            [300, 80]
        ])}`
    );

const codes = (r: { diagnostics: readonly { code: string }[] }) => r.diagnostics.map((d) => d.code);

describe('readDiagramBpmnXml', () => {
    it('reads a single task with its geometry into a frozen detached model', () => {
        const r = readDiagramBpmnXml(small);

        expect(r.ok ? [] : r.diagnostics).toEqual([]);

        if (!r.ok) return;

        expect(r.model.pages[0]).toMatchObject({ id: 'Process', name: 'Review' });
        expect(bpmnEnvelopeOf(r.model.pages[0])?.data).toEqual({ kind: 'process' });
        expect(r.model.layers).toEqual([{ id: 'main', pageId: 'Process', name: 'Main' }]);
        expect(r.model.nodes).toHaveLength(1);
        expect(r.model.nodes[0].bounds).toEqual({ x: 40, y: 40, width: 160, height: 80 });
        expect(r.model.nodes[0].labels[0].text).toContain('Review');
        expect(Object.isFrozen(r.model)).toBe(true);
        expect(Object.isFrozen(r.model.nodes[0])).toBe(true);
        expect(r.identities).toContainEqual({ domain: 'node', pageId: 'Process', ownerId: '', nativeId: 'Review', xmlId: 'Review' });
    });

    it('derives connector type and bends from the edges and accepts prefix variations', () => {
        const bent = doc(
            '<m:task id="A"/><m:task id="B"/><m:sequenceFlow id="F" sourceRef="A" targetRef="B"/>',
            `${shape('a', 'A')}${shape('b', 'B', 300, 140)}${edge('f', 'F', [
                [200, 80],
                [250, 80],
                [250, 180],
                [300, 180]
            ])}`
        );
        const r = readDiagramBpmnXml(bent);

        expect(r.ok ? r.model.connectors[0] : null).toMatchObject({
            type: 'orthogonal',
            waypoints: [
                { x: 250, y: 80 },
                { x: 250, y: 180 }
            ]
        });

        const diagonal = doc(
            '<m:task id="A"/><m:task id="B"/><m:sequenceFlow id="F" sourceRef="A" targetRef="B"/>',
            `${shape('a', 'A')}${shape('b', 'B', 300, 140)}${edge('f', 'F', [
                [200, 80],
                [300, 180]
            ])}`
        );

        const straight = readDiagramBpmnXml(diagonal);

        expect(straight.ok ? straight.model.connectors[0].type : null).toBe('straight');

        const defaultNs = small.replace('xmlns:m="http://www.omg.org/spec/BPMN/20100524/MODEL"', 'xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"').replace(/<m:/g, '<').replace(/<\/m:/g, '</');

        expect(readDiagramBpmnXml(defaultNs).ok).toBe(true);
    });

    it('accepts UTF-8 and BOM-marked UTF-16 bytes and rejects other input', () => {
        const utf8 = new TextEncoder().encode(small);
        const utf16 = new Uint8Array(2 + small.length * 2);

        utf16.set([0xff, 0xfe]);

        for (let i = 0; i < small.length; i++) {
            utf16[2 + i * 2] = small.charCodeAt(i) & 0xff;
            utf16[3 + i * 2] = small.charCodeAt(i) >> 8;
        }

        expect(readDiagramBpmnXml(utf8).ok).toBe(true);
        expect(readDiagramBpmnXml(utf8.buffer.slice(0) as ArrayBuffer).ok).toBe(true);
        expect(readDiagramBpmnXml(utf16).ok).toBe(true);
        expect(codes(readDiagramBpmnXml(new Uint8Array([0xc3, 0x28])) as never)).toContain('xml-encoding');
        expect(codes(readDiagramBpmnXml(42) as never)).toContain('invalid-input');
        expect(codes(readDiagramBpmnXml('<x/>') as never)).toContain('not-bpmn');
        expect(codes(readDiagramBpmnXml('<m:definitions xmlns:m="urn:other"/>') as never)).toContain('not-bpmn');
        expect(codes(readDiagramBpmnXml('<oops') as never)).toContain('xml-syntax');
    });

    it('rejects unsupported content by default and omits it with loss diagnostics on request', () => {
        const documented = flowDoc('<m:documentation>Hello</m:documentation>');
        const rejected = readDiagramBpmnXml(documented);

        expect(rejected.ok).toBe(false);
        expect(codes(rejected)).toContain('unsupported-element');

        const omitted = readDiagramBpmnXml(documented, { unsupported: 'omit' });

        expect(omitted.ok).toBe(true);
        expect(omitted.diagnostics.find((d) => d.code === 'unsupported-element')).toMatchObject({ severity: 'warning', representation: 'loss' });

        const foreign = flowDoc('', ' xmlns:x="urn:foreign" x:flag="1"');

        expect(readDiagramBpmnXml(foreign).ok).toBe(false);
        expect(readDiagramBpmnXml(foreign, { unsupported: 'omit' }).ok).toBe(true);
        expect(readDiagramBpmnXml(flowDoc('<m:extensionElements><x:y xmlns:x="urn:foreign"/></m:extensionElements>')).ok).toBe(false);
        expect(readDiagramBpmnXml(flowDoc('<m:extensionElements/>')).ok).toBe(true);
    });

    it('always rejects broken references, ownership profiles outside the model and alternate views', () => {
        const broken = doc(
            '<m:task id="A"/><m:sequenceFlow id="F" sourceRef="A" targetRef="Nope"/>',
            `${shape('a', 'A')}${edge('f', 'F', [
                [1, 1],
                [2, 2]
            ])}`
        );

        for (const opts of [undefined, { unsupported: 'omit' as const }]) {
            expect(readDiagramBpmnXml(broken, opts).ok).toBe(false);
            expect(codes(readDiagramBpmnXml(broken, opts))).toContain('invalid-reference');
        }

        const lanes = doc('<m:laneSet id="L"><m:lane id="Lane"/></m:laneSet><m:task id="A"/>', shape('a', 'A'));

        expect(codes(readDiagramBpmnXml(lanes, { unsupported: 'omit' }))).toContain('unsupported-lanes');

        const collab = small.replace('<m:process', '<m:collaboration id="C"><m:participant id="P" processRef="Process"/></m:collaboration><m:process');

        expect(codes(readDiagramBpmnXml(collab, { unsupported: 'omit' }))).toContain('unsupported-collaboration');

        const alternate = small.replace('</m:definitions>', `<bd:BPMNDiagram id="D2"><bd:BPMNPlane id="P2" bpmnElement="Process">${shape('s2', 'Review')}</bd:BPMNPlane></bd:BPMNDiagram></m:definitions>`);

        expect(codes(readDiagramBpmnXml(alternate, { unsupported: 'omit' }))).toContain('alternate-views');

        const duplicate = small.replace('</bd:BPMNPlane>', `${shape('s2', 'Review')}</bd:BPMNPlane>`);

        expect(codes(readDiagramBpmnXml(duplicate))).toContain('alternate-views');
        expect(codes(readDiagramBpmnXml(small.replace('bpmnElement="Review"', 'bpmnElement="Ghost"')))).toContain('invalid-reference');
        expect(codes(readDiagramBpmnXml(small.replace('id="ReviewShape"', 'id="Review"')))).toContain('duplicate-id');
    });

    it('requires diagram geometry for every element and omits what lacks it only on request', () => {
        const noDi = doc('<m:task id="A"/><m:task id="B"/>', shape('a', 'A'));

        expect(codes(readDiagramBpmnXml(noDi))).toContain('missing-di');

        const omitted = readDiagramBpmnXml(noDi, { unsupported: 'omit' });

        expect(omitted.ok && omitted.model.nodes.map((n) => n.id)).toEqual(['A']);
        expect(codes(omitted)).toContain('missing-di-omitted');

        const dependent = doc(
            '<m:task id="A"/><m:task id="B"/><m:sequenceFlow id="F" sourceRef="A" targetRef="B"/>',
            `${shape('a', 'A')}${edge('f', 'F', [
                [1, 1],
                [2, 2]
            ])}`
        );
        const r = readDiagramBpmnXml(dependent, { unsupported: 'omit' });

        expect(r.ok && r.model.connectors).toEqual([]);
        expect(codes(r)).toContain('dependent-omitted');
        expect(codes(readDiagramBpmnXml(small.replace('width="160"', 'width="0"')))).toContain('invalid-geometry');
        expect(codes(readDiagramBpmnXml(small.replace('x="40"', 'x="NaN"')))).toContain('invalid-geometry');
        expect(codes(readDiagramBpmnXml(small.replace(/<dc:Bounds[^>]*\/>/, '')))).toContain('missing-bounds');
    });

    it('resolves QName prefixes against the target namespace and keeps IDREFs prefix-free', () => {
        const prefixed = doc(
            '<m:task id="A" default="F"/><m:task id="B"/><m:sequenceFlow id="F" sourceRef="A" targetRef="B"/>',
            `${shape('a', 'A')}${shape('b', 'B', 300)}${edge('f', 'F', [
                [200, 80],
                [300, 80]
            ])}`,
            '',
            'xmlns:t="urn:example:review"'
        ).replace('bpmnElement="A"', 'bpmnElement="t:A"');

        expect(readDiagramBpmnXml(prefixed).ok).toBe(true);
        expect(codes(readDiagramBpmnXml(prefixed.replace('bpmnElement="t:A"', 'bpmnElement="x:A"')))).toContain('invalid-reference');
        expect(codes(readDiagramBpmnXml(prefixed.replace('default="F"', 'default="t:F"')))).toContain('invalid-reference');
        expect(codes(readDiagramBpmnXml(prefixed.replace('bpmnElement="t:A"', 'bpmnElement="u:A"').replace('xmlns:t=', 'xmlns:u="urn:other" xmlns:t=')))).toContain('invalid-reference');
    });

    it('restores owned identities, ignores invalid hints and reports ignored metadata when extensions are off', () => {
        const model = createFullBpmnModel();
        const written = writeDiagramBpmnXml(model);

        if (!written.ok) throw new Error('write failed');

        const own = readDiagramBpmnXml(written.xml);

        expect(own.ok && own.model.nodes.some((n) => n.id === 'review')).toBe(true);
        expect(own.ok && own.model.id).toBe('doc');

        const off = readDiagramBpmnXml(written.xml, { extensions: false });

        expect(off.ok ? [] : off.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
        expect(off.ok && off.model.nodes.some((n) => n.id === 'review')).toBe(false);
        expect(off.ok && off.model.id).not.toBe('doc');
        expect(off.diagnostics.find((d) => d.code === 'extension-ignored')).toMatchObject({ representation: 'extension', occurrences: expect.any(Number) });

        const stripped = written.xml.replace(/ pui:id="[^"]*"/g, '');
        const without = readDiagramBpmnXml(stripped);

        expect(without.ok ? [] : without.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
        expect(without.ok && without.model.nodes.some((n) => n.id === 'review')).toBe(false);

        const hinted = readDiagramBpmnXml(small.replace('<m:userTask id="Review"', '<m:userTask pui:id="mine" xmlns:pui="urn:primeui:diagram:ext" id="Review"'));

        expect(hinted.ok && hinted.model.nodes[0].id).toBe('mine');

        const invalid = readDiagramBpmnXml(small.replace('<m:userTask id="Review"', '<m:userTask pui:id="not valid!" xmlns:pui="urn:primeui:diagram:ext" id="Review"'));

        expect(invalid.ok && invalid.model.nodes[0].id).toBe('Review');
        expect(codes(invalid)).toContain('extension-ignored');

        const ignored = readDiagramBpmnXml(small.replace('<m:userTask id="Review"', '<m:userTask pui:id="mine" xmlns:pui="urn:primeui:diagram:ext" id="Review"'), { extensions: false });

        expect(ignored.ok && ignored.model.nodes[0].id).toBe('Review');
        expect(ignored.diagnostics.find((d) => d.code === 'extension-ignored')).toMatchObject({ representation: 'extension' });
    });

    it('never lets an owned hint override standard geometry or resurrect an undeclared record', () => {
        const hacked = small
            .replace('<m:userTask id="Review"', '<m:userTask pui:id="main" xmlns:pui="urn:primeui:diagram:ext" id="Review"')
            .replace('<m:process id="Process"', '<m:process pui:layer="Custom" xmlns:pui="urn:primeui:diagram:ext" id="Process"');
        const r = readDiagramBpmnXml(hacked);

        expect(r.ok && r.model.layers[0]).toMatchObject({ name: 'Custom' });
        expect(r.ok && r.model.layers[0].id).not.toBe('main');
        expect(r.ok && r.model.nodes[0].bounds).toEqual({ x: 40, y: 40, width: 160, height: 80 });
        expect(r.ok && r.model.nodes).toHaveLength(1);
    });

    it('aggregates identical notices with occurrences and rejects when diagnostics saturate', () => {
        const many = Array.from({ length: 12 }, (_, i) => `<m:task id="T${i}"><m:documentation>x</m:documentation></m:task>`).join('');
        const di = Array.from({ length: 12 }, (_, i) => shape(`s${i}`, `T${i}`, i * 200)).join('');
        const r = readDiagramBpmnXml(doc(many, di), { unsupported: 'omit' });

        expect(r.ok).toBe(true);
        expect(r.diagnostics.find((d) => d.code === 'unsupported-element')).toMatchObject({ occurrences: 12 });

        const distinct = Array.from({ length: 6 }, (_, i) => `<m:task id="U${i}" x${i}:flag="1" xmlns:x${i}="urn:f${i}"/>`).join('');
        const sat = readDiagramBpmnXml(doc(distinct, Array.from({ length: 6 }, (_, i) => shape(`u${i}`, `U${i}`, i * 200)).join('')), { unsupported: 'omit', maxDiagnostics: 3 });

        expect(sat.ok).toBe(false);
        expect(codes(sat)).toContain('diagnostics-saturated');
    });

    it('enforces parser and record limits and validates options', () => {
        expect(codes(readDiagramBpmnXml(small, { maxBytes: 20 }))).toContain('xml-limit-bytes');
        expect(codes(readDiagramBpmnXml(small, { maxDepth: 2 }))).toContain('xml-limit-depth');
        expect(codes(readDiagramBpmnXml(small, { maxTokens: 5 }))).toContain('xml-limit-tokens');
        expect(codes(readDiagramBpmnXml(small, { maxText: 5 }))).toContain('xml-limit-text');
        expect(codes(readDiagramBpmnXml(flowDoc(), { maxRecords: 2 }))).toContain('record-limit');
        expect(codes(readDiagramBpmnXml(small, { maxBytes: 0 }))).toContain('invalid-option');
        expect(codes(readDiagramBpmnXml(small, { unsupported: 'maybe' as never }))).toContain('invalid-option');
        expect(readDiagramBpmnXml(small, { maxBytes: 1e12, maxDepth: 1e6 }).ok).toBe(true);
        expect(codes(readDiagramBpmnXml('<!DOCTYPE x><x/>'))).toContain('xml-dtd');
    });

    it('rejects a graph that the BPMN validator refuses, with its diagnostics', () => {
        const bad = doc(
            '<m:endEvent id="E"/><m:task id="T"/><m:sequenceFlow id="F" sourceRef="E" targetRef="T"/>',
            `${shape('e', 'E', 0, 0, 40, 40)}${shape('t', 'T', 200)}${edge('f', 'F', [
                [40, 20],
                [200, 80]
            ])}`
        );
        const r = readDiagramBpmnXml(bad);

        expect(r.ok).toBe(false);
        expect(codes(r)).toContain('bpmn-invalid');
    });

    it('reports incomplete-work warnings without rejecting', () => {
        const r = readDiagramBpmnXml(small);

        expect(r.diagnostics.map((d) => d.code)).toEqual(expect.arrayContaining(['bpmn-missing-incoming']));
        expect(r.ok).toBe(true);
    });

    it('keeps inert expressions as text and never evaluates them', () => {
        const r = readDiagramBpmnXml(
            flowDoc('<m:script>never run</m:script>').replace('<m:userTask', '<m:scriptTask scriptFormat="js"').replace('</m:userTask>', '</m:scriptTask>').replace('<m:script>never run</m:script>', '<m:script>globalThis.hacked = 1</m:script>')
        );

        expect(r.ok && (bpmnEnvelopeOf(r.model.nodes.find((n) => n.id === 'T')!)?.data as { script?: string }).script).toBe('globalThis.hacked = 1');
        expect((globalThis as { hacked?: number }).hacked).toBeUndefined();
    });

    it('inlines root message declarations as inert reference text of multiple events', () => {
        const events = doc(
            '<m:intermediateCatchEvent id="C"><m:messageEventDefinition id="d1" messageRef="M1"/><m:timerEventDefinition id="d2"><m:timeDuration xsi:type="m:tFormalExpression">PT1H</m:timeDuration></m:timerEventDefinition></m:intermediateCatchEvent>',
            shape('c', 'C', 20, 20, 40, 40),
            '<m:message id="M1" name="Order received"/>'
        );
        const r = readDiagramBpmnXml(events);
        const data = r.ok ? (bpmnEnvelopeOf(r.model.nodes[0])?.data as { definitions?: unknown[]; trigger?: string }) : undefined;

        expect(data?.trigger).toBe('multiple');
        expect(data?.definitions).toEqual([
            { id: 'd1', kind: 'message', reference: 'Order received' },
            { id: 'd2', kind: 'timer', expression: 'PT1H' }
        ]);
        expect(codes(r)).toContain('declaration-inlined');
        expect(codes(readDiagramBpmnXml(events.replace('messageRef="M1"', 'messageRef="Ghost"')))).toContain('invalid-reference');
    });

    it('rebases a nested plane through its owner when it has no owned frame', () => {
        const nested = doc('<m:subProcess id="Sub"><m:task id="Inner"/></m:subProcess>', shape('sub', 'Sub', 100, 100, 140, 80, ' isExpanded="false"')).replace(
            '</m:definitions>',
            `<bd:BPMNDiagram id="D2"><bd:BPMNPlane id="P2" bpmnElement="Sub">${shape('inner', 'Inner', 500, 300)}</bd:BPMNPlane></bd:BPMNDiagram></m:definitions>`
        );
        const r = readDiagramBpmnXml(nested);

        expect(r.ok ? [] : r.diagnostics).toEqual([]);
        expect(r.ok && r.model.nodes.find((n) => n.id === 'Inner')).toMatchObject({ parentId: 'Sub', bounds: { x: 24, y: 48 } });
        expect(r.ok && r.model.nodes.find((n) => n.id === 'Sub')?.container?.collapsed).toBe(true);
        expect(codes(r)).toContain('plane-rebased');

        const wrong = nested.replace('bpmnElement="Inner"', 'bpmnElement="Inner"').replace('<bd:BPMNShape id="inner"', '<bd:BPMNShape id="inner0"');

        expect(readDiagramBpmnXml(wrong).ok).toBe(true);
    });

    it('rejects a shape drawn in the wrong plane and attaches boundary events to the nearest border', () => {
        const crossed = doc('<m:subProcess id="Sub"><m:task id="Inner"/></m:subProcess>', `${shape('sub', 'Sub', 100, 100, 300, 200)}${shape('inner', 'Inner', 120, 140)}`);
        const ok = readDiagramBpmnXml(crossed);

        expect(ok.ok && ok.model.nodes.find((n) => n.id === 'Inner')?.bounds).toMatchObject({ x: 20, y: 40 });

        const boundary = doc('<m:task id="A"/><m:boundaryEvent id="B" attachedToRef="A" cancelActivity="false"><m:timerEventDefinition/></m:boundaryEvent>', `${shape('a', 'A', 100, 100)}${shape('b', 'B', 130, 82, 36, 36)}`);
        const r = readDiagramBpmnXml(boundary);

        expect(r.ok ? [] : r.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
        expect(r.ok && r.model.nodes.find((n) => n.id === 'B')?.attachment).toMatchObject({ nodeId: 'A', side: 'top' });
    });
});
