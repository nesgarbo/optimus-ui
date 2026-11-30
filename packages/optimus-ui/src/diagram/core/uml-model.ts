/**
 * The UML Class profile: saved data (`extensions.primeuiNotation` of the `uml-class` module), strict reading, row text and the derived
 * presentation (compartments, ports, relationship markers and end labels) that factories, validators and editors share.
 *
 * @module diagram/core/uml-model
 */
import type {
    DiagramBounds,
    DiagramCompartment,
    DiagramConnectorRecord,
    DiagramEndpoint,
    DiagramJsonValue,
    DiagramLabelRecord,
    DiagramNodeRecord,
    DiagramPortRecord,
    DiagramReadonly,
    DiagramRecord,
    DiagramUmlClassifier,
    DiagramUmlData,
    DiagramUmlRelationship,
    DiagramUmlRow,
    DiagramUmlVisibility
} from '@openng/optimus-ui/types/diagram';
import { layoutDiagramCompartments } from './compartments';
import { NotationIssues, createNotationEnvelope, readNotationData } from './notation-support';

export const UML_MODULE_ID = 'uml-class';
export const UML_VERSION = 1;
export const UML_NODE_TYPE = 'uml-class';

/** The limits of the profile. */
export const DIAGRAM_UML_LIMITS = Object.freeze({ name: 128, descriptiveText: 256, rowsPerCompartment: 100, parameters: 16 });

/** The longest formatted row text. */
export const UML_ROW_TEXT_LIMIT = 2048;

export const UML_VISIBILITIES = ['public', 'private', 'protected', 'package'] as const;
export const UML_RELATIONSHIPS = ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency'] as const;

type Classifier = DiagramReadonly<DiagramUmlClassifier>;
type Relationship = DiagramReadonly<DiagramUmlRelationship>;
type Row = DiagramReadonly<DiagramUmlRow>;

const VISIBILITY_MARK: Record<DiagramUmlVisibility, string> = { public: '+', private: '-', protected: '#', package: '~' };
const COMPARTMENT_KINDS = { class: ['attributes', 'operations'], interface: ['attributes', 'operations'], enumeration: ['literals'] } as const;
const ROW_KIND = { attributes: 'attribute', operations: 'operation', literals: 'literal' } as const;

/** The saved envelope of UML data. */
export function umlEnvelope(data: DiagramReadonly<DiagramUmlData>): DiagramJsonValue {
    return createNotationEnvelope(UML_MODULE_ID, UML_VERSION, data);
}

/** The text a member row shows: visibility mark, name and the type, default, signature or return type that apply. */
export function formatDiagramUmlRow(r: Row): string {
    if (r.kind === 'literal') return r.name;

    const head = `${VISIBILITY_MARK[r.visibility] ?? '+'} ${r.name}`;

    if (r.kind === 'attribute') return head + (r.type ? `: ${r.type}` : '') + (r.default ? ` = ${r.default}` : '');

    const parameters = r.parameters.map((p) => [p.direction, p.name + (p.type ? `: ${p.type}` : '') + (p.default ? ` = ${p.default}` : '')].filter(Boolean).join(' ')).join(', ');

    return `${head}(${parameters})${r.returnType ? `: ${r.returnType}` : ''}`;
}

/** The compartments a classifier draws: a header with the stereotype and name, then one compartment per member list. */
export function umlCompartments(data: Classifier): DiagramCompartment[] {
    const marks = [data.stereotype ? `«${data.stereotype}»` : data.kind === 'class' ? '' : `«${data.kind}»`, data.abstract ? '{abstract}' : ''].filter(Boolean);
    const header: DiagramCompartment = { id: data.headerId, title: data.name, emphasis: true, rows: [], ...(marks.length ? { subtitle: marks.join(' ') } : {}) };

    return [
        header,
        ...data.compartments.map((c) => ({
            id: c.id,
            title: c.kind,
            ...(c.collapsed ? { collapsed: true } : {}),
            rows: c.rows.map((r) => ({
                id: r.id,
                text: formatDiagramUmlRow(r),
                leftPortId: r.leftPortId,
                rightPortId: r.rightPortId,
                ...(r.kind !== 'literal' && r.static ? { underline: true } : {}),
                ...(r.kind === 'operation' && r.abstract ? { italic: true } : {})
            }))
        }))
    ];
}

/** How many text lines the compartments of a classifier draw. */
export function umlLineCount(compartments: readonly DiagramReadonly<DiagramCompartment>[]): number {
    return compartments.reduce((n, c) => n + (c.subtitle ? 1 : 0) + (c.title ? 1 : 0) + (c.collapsed ? 0 : c.rows.length), 0);
}

/** The marker and dash of each relationship kind. Diamonds belong to the source (the whole). */
export function umlRelationshipAppearance(data: Relationship): Pick<DiagramConnectorRecord, 'sourceDecorator' | 'targetDecorator' | 'strokeDash'> {
    switch (data.relationship) {
        case 'aggregation':
            return { sourceDecorator: { kind: 'hollow-diamond', size: 14 }, ...(data.target?.navigable ? { targetDecorator: { kind: 'open-arrow', size: 12 } } : {}) };
        case 'composition':
            return { sourceDecorator: { kind: 'diamond', size: 14 }, ...(data.target?.navigable ? { targetDecorator: { kind: 'open-arrow', size: 12 } } : {}) };
        case 'generalization':
            return { targetDecorator: { kind: 'hollow-triangle', size: 14 } };
        case 'realization':
            return { targetDecorator: { kind: 'hollow-triangle', size: 14 }, strokeDash: [6, 4] };
        case 'dependency':
            return { targetDecorator: { kind: 'open-arrow', size: 12 }, strokeDash: [6, 4] };
        default:
            return { ...(data.source?.navigable ? { sourceDecorator: { kind: 'open-arrow' as const, size: 12 } } : {}), ...(data.target?.navigable ? { targetDecorator: { kind: 'open-arrow' as const, size: 12 } } : {}) };
    }
}

/** The owned labels of the ends: the role and multiplicity text next to each end that has any. */
export function umlRelationshipLabels(id: string, data: Relationship): DiagramLabelRecord[] {
    const labels: DiagramLabelRecord[] = [];

    for (const end of ['source', 'target'] as const) {
        const text = [data[end]?.role, data[end]?.multiplicity].filter(Boolean).join(' ');

        if (text) labels.push({ id: `${id}:${end}-end`, text, position: { x: 0, y: 0 }, path: { fraction: end === 'source' ? 0.12 : 0.88, offset: -12, rotate: 'none' } });
    }

    return labels;
}

/** The physical ports of the member rows, anchored by the layout of the compartments. */
export function umlPorts(compartments: readonly DiagramReadonly<DiagramCompartment>[], width: number, height: number): DiagramPortRecord[] {
    return layoutDiagramCompartments(compartments, width, height).anchors.map((a) => ({ id: a.portId, position: { x: a.position.x, y: a.position.y }, direction: 'both' as const }));
}

/**
 * A classifier node whose metadata, compartments and row ports agree. It constructs the record only; committing it is an edit
 * (`DiagramUmlEditor.create`).
 */
export function createDiagramUmlNode(data: Classifier, placement: { id: string; pageId: string; layerId: string; bounds: DiagramBounds; parentId?: string }): DiagramNodeRecord {
    const compartments = umlCompartments(data);

    return {
        id: placement.id,
        pageId: placement.pageId,
        layerId: placement.layerId,
        type: UML_NODE_TYPE,
        bounds: { ...placement.bounds },
        rotation: 0,
        ports: umlPorts(compartments, placement.bounds.width, placement.bounds.height),
        labels: [],
        compartments,
        data: { title: data.name || data.kind },
        ...(placement.parentId !== undefined ? { parentId: placement.parentId } : {}),
        extensions: { primeuiNotation: umlEnvelope(data) as { [key: string]: DiagramJsonValue } }
    };
}

/** A relationship connector with the markers and owned end labels its metadata asks for. */
export function createDiagramUmlRelationship(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: Relationship): DiagramConnectorRecord {
    return {
        id,
        pageId,
        layerId,
        type: 'straight',
        source: structuredClone(source) as DiagramEndpoint,
        target: structuredClone(target) as DiagramEndpoint,
        waypoints: [],
        labels: umlRelationshipLabels(id, data),
        ...umlRelationshipAppearance(data),
        extensions: { primeuiNotation: umlEnvelope(data) as { [key: string]: DiagramJsonValue } }
    };
}

function checkEnd(issues: NotationIssues, end: unknown, path: string, kind: Relationship['relationship']): void {
    if (!issues.shape(end, path, ['role', 'multiplicity', 'navigable'])) return;

    if (kind !== 'association' && kind !== 'aggregation' && kind !== 'composition') issues.add(path, 'This relationship has no role, multiplicity or navigability.');

    if ('role' in end) issues.text(end['role'], path + '/role', DIAGRAM_UML_LIMITS.name);

    if ('multiplicity' in end) issues.text(end['multiplicity'], path + '/multiplicity', DIAGRAM_UML_LIMITS.name);

    if ('navigable' in end && end['navigable'] !== true) issues.add(path + '/navigable', 'Must be true when present.');
}

function checkParameters(issues: NotationIssues, value: unknown, path: string): void {
    if (!issues.array(value, path, DIAGRAM_UML_LIMITS.parameters)) return;

    value.forEach((p, i) => {
        const base = `${path}/${i}`;

        if (!issues.shape(p, base, ['name', 'type', 'direction', 'default'], ['name'])) return;

        issues.text(p['name'], base + '/name', DIAGRAM_UML_LIMITS.name);

        if ('type' in p) issues.text(p['type'], base + '/type', DIAGRAM_UML_LIMITS.descriptiveText);

        if ('default' in p) issues.text(p['default'], base + '/default', DIAGRAM_UML_LIMITS.descriptiveText);

        if ('direction' in p) issues.oneOf(p['direction'], base + '/direction', ['in', 'out', 'inout']);
    });
}

function checkRow(issues: NotationIssues, row: unknown, path: string, kind: 'attribute' | 'operation' | 'literal', classifier: Record<string, unknown>, seen: Set<string>): void {
    const common = ['kind', 'id', 'name', 'leftPortId', 'rightPortId'];
    const allowed = kind === 'literal' ? common : kind === 'attribute' ? [...common, 'visibility', 'type', 'default', 'static'] : [...common, 'visibility', 'parameters', 'returnType', 'static', 'abstract'];
    const required = kind === 'literal' ? common : kind === 'attribute' ? [...common, 'visibility'] : [...common, 'visibility', 'parameters'];

    if (!issues.shape(row, path, allowed, required)) return;

    if (row['kind'] !== kind) issues.add(path + '/kind', `Must be ${kind} in this compartment.`);

    for (const key of ['id', 'leftPortId', 'rightPortId'] as const) if (issues.id(row[key], `${path}/${key}`)) issues.unique(seen, row[key] as string, `${path}/${key}`);

    issues.text(row['name'], path + '/name', DIAGRAM_UML_LIMITS.name);

    if (kind === 'literal') return;

    if (issues.oneOf(row['visibility'], path + '/visibility', UML_VISIBILITIES) && classifier['kind'] === 'interface' && row['visibility'] !== 'public') issues.add(path + '/visibility', 'Interface members are public.');

    for (const key of ['type', 'default', 'returnType'] as const) if (key in row) issues.text(row[key], `${path}/${key}`, DIAGRAM_UML_LIMITS.descriptiveText);

    for (const key of ['static', 'abstract'] as const) if (key in row) issues.bool(row[key], `${path}/${key}`);

    if (kind === 'operation') {
        checkParameters(issues, row['parameters'], path + '/parameters');

        if (row['static'] === true && row['abstract'] === true) issues.add(path, 'An operation cannot be both static and abstract.');
    }
}

/** Strictly checks classifier data against the profile (shape, limits, identity, compartment structure). */
export function checkUmlClassifier(value: unknown, issues: NotationIssues, base = ''): void {
    if (!issues.shape(value, base, ['kind', 'name', 'stereotype', 'abstract', 'headerId', 'compartments'], ['kind', 'name', 'headerId', 'compartments'])) return;

    const kind = value['kind'];

    if (!issues.oneOf(kind, base + '/kind', ['class', 'interface', 'enumeration'])) return;

    issues.text(value['name'], base + '/name', DIAGRAM_UML_LIMITS.name);

    if ('stereotype' in value) issues.text(value['stereotype'], base + '/stereotype', DIAGRAM_UML_LIMITS.name);

    if ('abstract' in value && issues.bool(value['abstract'], base + '/abstract') && value['abstract'] && kind !== 'class') issues.add(base + '/abstract', 'Only a class can be abstract.');

    const seen = new Set<string>();

    if (issues.id(value['headerId'], base + '/headerId')) issues.unique(seen, value['headerId'] as string, base + '/headerId');

    if (!issues.array(value['compartments'], base + '/compartments', 2)) return;

    const expected = COMPARTMENT_KINDS[kind];

    if (value['compartments'].length !== expected.length) issues.add(base + '/compartments', `A ${kind} has exactly ${expected.join(' and ')}.`);

    value['compartments'].forEach((c, i) => {
        const path = `${base}/compartments/${i}`;

        if (!issues.shape(c, path, ['id', 'kind', 'collapsed', 'rows'], ['id', 'kind', 'rows'])) return;

        if (issues.id(c['id'], path + '/id')) issues.unique(seen, c['id'] as string, path + '/id');

        if (!issues.oneOf(c['kind'], path + '/kind', ['attributes', 'operations', 'literals'])) return;

        if (c['kind'] !== expected[i]) issues.add(path + '/kind', `Expected ${expected[i] ?? 'no'} compartment here.`);

        if ('collapsed' in c) issues.bool(c['collapsed'], path + '/collapsed');

        if (!issues.array(c['rows'], path + '/rows', DIAGRAM_UML_LIMITS.rowsPerCompartment)) return;

        c['rows'].forEach((row, j) => checkRow(issues, row, `${path}/rows/${j}`, ROW_KIND[c['kind'] as keyof typeof ROW_KIND], value, seen));
    });
}

/** Strictly checks relationship data. */
export function checkUmlRelationship(value: unknown, issues: NotationIssues, base = ''): void {
    if (!issues.shape(value, base, ['kind', 'relationship', 'source', 'target'], ['kind', 'relationship'])) return;

    if (value['kind'] !== 'relationship') issues.add(base + '/kind', 'Must be relationship.');

    if (!issues.oneOf(value['relationship'], base + '/relationship', UML_RELATIONSHIPS)) return;

    for (const end of ['source', 'target'] as const) if (end in value) checkEnd(issues, value[end], `${base}/${end}`, value['relationship'] as Relationship['relationship']);
}

/** The usable UML data of a record, or `undefined` when it has none, uses another module or version, is unresolved or breaks the profile. */
export function readDiagramUml(record: DiagramReadonly<DiagramRecord>): DiagramReadonly<DiagramUmlData> | undefined {
    const data = readNotationData(record, UML_MODULE_ID, UML_VERSION);

    if (!data) return undefined;

    const issues = new NotationIssues();

    if (data['kind'] === 'relationship') checkUmlRelationship(data, issues);
    else checkUmlClassifier(data, issues);

    return issues.list.length ? undefined : (data as unknown as DiagramReadonly<DiagramUmlData>);
}
