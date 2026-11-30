import { describe, expect, it } from 'vitest';
import type { DiagramEndpoint, DiagramErEntity, DiagramModel, DiagramUmlClassifier } from '@openng/optimus-ui/types/diagram';
import { DiagramErEditor } from './er-editor';
import { createDiagramErModule } from './er-module';
import { createDiagramErNode, readDiagramEr } from './er-model';
import { diagramErWarnings } from './er-validate';
import { layoutDiagramCompartments } from './compartments';
import { planDiagramPaste, captureDiagramClipboard } from './clipboard';
import { createDiagramSession } from './session';
import { createDiagramStore } from './store';
import { DiagramUmlEditor } from './uml-editor';
import { createDiagramUmlModule } from './uml-module';
import { createDiagramUmlNode, formatDiagramUmlRow, readDiagramUml } from './uml-model';
import { diagramUmlWarnings } from './uml-validate';

const node = (nodeId: string, portId?: string): DiagramEndpoint => ({ kind: 'node', nodeId, ...(portId ? { portId } : {}) });
const empty = (id: string): DiagramModel => ({ schemaVersion: 1, id, pages: [{ id: 'p', name: 'P' }], layers: [{ id: 'l', pageId: 'p', name: 'L' }], nodes: [], connectors: [] });

function classifier(id: string, kind: DiagramUmlClassifier['kind'], name: string): DiagramUmlClassifier {
    const row = (s: string) => ({ id: `${id}:${s}`, leftPortId: `${id}:${s}:left`, rightPortId: `${id}:${s}:right` });

    return {
        kind,
        name,
        headerId: `${id}:header`,
        compartments:
            kind === 'enumeration'
                ? [{ id: `${id}:literals`, kind: 'literals', rows: [{ ...row('draft'), kind: 'literal', name: 'Draft' }] }]
                : [
                      { id: `${id}:attributes`, kind: 'attributes', rows: [{ ...row('number'), kind: 'attribute', name: 'number', type: 'String', visibility: 'public' }] },
                      {
                          id: `${id}:operations`,
                          kind: 'operations',
                          rows: [{ ...row('save'), kind: 'operation', name: 'save', visibility: 'public', parameters: [{ name: 'v', type: 'Integer', direction: 'in', default: '1' }], returnType: 'Boolean' }]
                      }
                  ]
    };
}

function umlSetup() {
    const store = createDiagramStore(empty('uml'), { notationModules: [createDiagramUmlModule()] });

    if (store.ok === false) throw Error('store');

    const session = createDiagramSession(store.value, 'p');
    const editor = new DiagramUmlEditor(store.value, session);
    const add = (id: string, kind: DiagramUmlClassifier['kind'], name: string, x = 0) => editor.create(classifier(id, kind, name), { id, pageId: 'p', layerId: 'l', bounds: { x, y: 0, width: 250, height: 210 } });

    return { store: store.value, session, editor, add };
}

describe('compartments', () => {
    it('share the height between lines and anchor row ports', () => {
        const scene = layoutDiagramCompartments(createDiagramUmlNode(classifier('c', 'class', 'C'), { id: 'c', pageId: 'p', layerId: 'l', bounds: { x: 0, y: 0, width: 250, height: 210 } }).compartments!, 250, 210);

        expect(scene.rows.map((r) => r.bounds.height)).toEqual(Array(5).fill(42));
        expect(scene.separators).toEqual([42, 126]);
        expect(scene.anchors).toContainEqual({ portId: 'c:number:left', position: { x: 0, y: 105 } });
    });
});

describe('UML Class', () => {
    it('formats rows and commits classifiers and relationships', () => {
        const { store, add, editor } = umlSetup();

        expect(formatDiagramUmlRow(classifier('c', 'class', 'C').compartments[1].rows[0])).toBe('+ save(in v: Integer = 1): Boolean');
        expect(add('order', 'class', 'Order').status).toBe('committed');
        expect(add('base', 'class', 'Entity', 400).status).toBe('committed');
        expect(add('repo', 'interface', 'Repository', 800).status).toBe('committed');
        expect(editor.connect('g', 'p', 'l', node('order'), node('base'), { kind: 'relationship', relationship: 'generalization' }).result?.status).toBe('committed');
        expect(editor.connect('r', 'p', 'l', node('order'), node('repo'), { kind: 'relationship', relationship: 'realization' }).result?.status).toBe('committed');
        expect(editor.connect('bad', 'p', 'l', node('order'), node('base'), { kind: 'relationship', relationship: 'realization' }).result?.status).not.toBe('committed');
        expect(readDiagramUml(store.getRecord('nodes', 'order')!)).toMatchObject({ kind: 'class', name: 'Order' });
        expect(diagramUmlWarnings(store.getSnapshot())).toEqual([]);
    });

    it('keeps identities on rename and rejects removing a connected row', () => {
        const { store, add, editor } = umlSetup();

        add('order', 'class', 'Order');
        add('repo', 'interface', 'Repository', 400);
        editor.connect('s', 'p', 'l', node('order', 'order:number:right'), node('repo', 'repo:number:left'), { kind: 'relationship', relationship: 'association', target: { role: 'storage', multiplicity: '1', navigable: true } });

        const data = JSON.parse(JSON.stringify(readDiagramUml(store.getRecord('nodes', 'order')!))) as DiagramUmlClassifier;

        data.compartments[0].rows[0].name = 'orderNumber';
        expect(editor.update('order', data).status).toBe('committed');
        expect(store.getRecord('nodes', 'order')!.compartments![1].rows[0]).toMatchObject({ id: 'order:number', text: '+ orderNumber: String' });
        data.compartments[0].rows = [];
        expect(editor.update('order', data).status).toBe('rejected');
        expect(store.getRecord('nodes', 'order')!.compartments![1].rows).toHaveLength(1);
    });

    it('warns about empty names without rejecting them', () => {
        const { store, add } = umlSetup();

        expect(add('blank', 'class', '').status).toBe('committed');
        expect(diagramUmlWarnings(store.getSnapshot()).length).toBe(1);
    });

    it('remaps classifier identities when pasted', () => {
        const { store, add } = umlSetup();

        add('order', 'class', 'Order');

        const captured = captureDiagramClipboard(store.getSnapshot(), ['order'], { notationModules: [createDiagramUmlModule()] });

        expect(captured.ok).toBe(true);

        if (captured.ok === false) return;

        const plan = planDiagramPaste(store.getSnapshot(), captured.fragment, { pageId: 'p', layerId: 'l' } as never, { notationModules: [createDiagramUmlModule()] });

        expect(plan.ok).toBe(true);
    });
});

function entity(id: string, name: string): DiagramErEntity {
    const field = (key: string, primary = false) => ({ id: `${id}:${key}`, name: key, leftPortId: `${id}:${key}:left`, rightPortId: `${id}:${key}:right`, datatype: 'Integer', nullable: !primary, ...(primary ? { primary: true } : {}) });

    return { kind: 'entity', name, headerId: `${id}:header`, fieldsId: `${id}:fields`, fields: [field('id', true), field('code')] };
}

describe('ER', () => {
    it('commits entities, rejects a nullable primary key and warns about a missing one', () => {
        const store = createDiagramStore(empty('er'), { notationModules: [createDiagramErModule()] });

        if (store.ok === false) throw Error('store');

        const editor = new DiagramErEditor(store.value, createDiagramSession(store.value, 'p'));
        const bounds = { x: 0, y: 0, width: 250, height: 155 };

        expect(editor.create(entity('customer', 'Customer'), { id: 'customer', pageId: 'p', layerId: 'l', bounds }).status).toBe('committed');
        expect(editor.create(entity('order', 'Order'), { id: 'order', pageId: 'p', layerId: 'l', bounds: { ...bounds, x: 400 } }).status).toBe('committed');
        expect(
            editor.connect('orders', 'p', 'l', node('customer', 'customer:id:right'), node('order', 'order:code:left'), {
                kind: 'relationship',
                relationship: 'non-identifying',
                name: 'places',
                source: { cardinality: '1..1' },
                target: { cardinality: '0..many' }
            }).result?.status
        ).toBe('committed');

        const data = JSON.parse(JSON.stringify(readDiagramEr(store.value.getRecord('nodes', 'customer')!))) as DiagramErEntity;

        data.fields[0].nullable = true;
        expect(editor.update('customer', data).status).toBe('rejected');
        data.fields[0].nullable = false;
        data.fields[0].primary = false;
        expect(editor.update('customer', data).status).toBe('committed');
        expect(diagramErWarnings(store.value.getSnapshot()).map((w) => w.id)).toEqual(['customer']);
        expect(createDiagramErNode(entity('x', 'X'), { id: 'x', pageId: 'p', layerId: 'l', bounds }).compartments![1].rows[0].text).toBe('[PK] id: Integer NOT NULL');
    });
});

describe('collapsed compartments', () => {
    it('keep their row ports anchored at the title line', () => {
        const compartments = createDiagramErNode({ ...entity('c', 'C'), collapsed: true }, { id: 'c', pageId: 'p', layerId: 'l', bounds: { x: 0, y: 0, width: 250, height: 80 } }).compartments!;
        const scene = layoutDiagramCompartments(compartments, 250, 80);

        expect(scene.rows).toHaveLength(2);
        expect(scene.anchors.map((a) => a.portId)).toContain('c:id:left');
        expect(scene.anchors.find((a) => a.portId === 'c:id:right')!.position.y).toBe(60);
    });

    it('collapse and expand an entity that has a connected field', () => {
        const store = createDiagramStore(empty('er'), { notationModules: [createDiagramErModule()] });

        if (store.ok === false) throw Error('store');

        const editor = new DiagramErEditor(store.value, createDiagramSession(store.value, 'p'));
        const bounds = { x: 0, y: 0, width: 250, height: 155 };

        editor.create(entity('a', 'A'), { id: 'a', pageId: 'p', layerId: 'l', bounds });
        editor.create(entity('b', 'B'), { id: 'b', pageId: 'p', layerId: 'l', bounds: { ...bounds, x: 400 } });
        editor.connect('r', 'p', 'l', node('a', 'a:id:right'), node('b', 'b:code:left'), { kind: 'relationship', relationship: 'identifying', source: { cardinality: '1..1' }, target: { cardinality: '0..many' } });

        const data = JSON.parse(JSON.stringify(readDiagramEr(store.value.getRecord('nodes', 'a')!))) as DiagramErEntity;

        data.collapsed = true;
        expect(editor.update('a', data).status).toBe('committed');
        expect(store.value.getRecord('nodes', 'a')!.bounds.height).toBe(77.5);
        delete data.collapsed;
        expect(editor.update('a', data).status).toBe('committed');
        expect(store.value.getRecord('nodes', 'a')!.bounds.height).toBe(155);
    });
});
