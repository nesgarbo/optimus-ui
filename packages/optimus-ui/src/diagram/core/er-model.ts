/**
 * The Entity Relationship profile: saved data (`extensions.primeuiNotation` of the `er` module), strict reading, field text and the derived
 * presentation (compartments, ports, relationship markers and labels) that factories, validators and editors share.
 *
 * @module diagram/core/er-model
 */
import type {
    DiagramBounds,
    DiagramCompartment,
    DiagramConnectorRecord,
    DiagramEndpoint,
    DiagramErCardinality,
    DiagramErData,
    DiagramErEntity,
    DiagramErField,
    DiagramErRelationship,
    DiagramJsonValue,
    DiagramLabelRecord,
    DiagramNodeRecord,
    DiagramPortRecord,
    DiagramReadonly,
    DiagramRecord
} from '@openng/optimus-ui/types/diagram';
import { layoutDiagramCompartments } from './compartments';
import { NotationIssues, createNotationEnvelope, readNotationData } from './notation-support';
import { DIAGRAM_CARDINALITIES } from './routing-decorators';

export const ER_MODULE_ID = 'er';
export const ER_VERSION = 1;
export const ER_NODE_TYPE = 'er-entity';

/** The cardinalities of a relationship end. */
export const DIAGRAM_ER_CARDINALITIES = DIAGRAM_CARDINALITIES;

export const ER_LIMITS = Object.freeze({ name: 128, text: 256, fields: 100 });

type Entity = DiagramReadonly<DiagramErEntity>;
type Relationship = DiagramReadonly<DiagramErRelationship>;

/** The saved envelope of ER data. */
export function erEnvelope(data: DiagramReadonly<DiagramErData>): DiagramJsonValue {
    return createNotationEnvelope(ER_MODULE_ID, ER_VERSION, data);
}

/** The text a field row shows: its markers, name, datatype, nullability and default. */
export function formatDiagramErField(f: DiagramReadonly<DiagramErField>): string {
    const marks = [f.primary ? 'PK' : '', f.foreign ? 'FK' : '', f.unique ? 'UQ' : ''].filter(Boolean).map((m) => `[${m}]`);

    return `${marks.join('')}${marks.length ? ' ' : ''}${f.name}${f.datatype ? `: ${f.datatype}` : ''} ${f.nullable ? 'NULL' : 'NOT NULL'}${f.default ? ` = ${f.default}` : ''}`;
}

/** The compartments an entity draws: its name, then a `fields` compartment (collapsed hides the rows). */
export function erCompartments(data: Entity): DiagramCompartment[] {
    return [
        { id: data.headerId, title: data.name, emphasis: true, rows: [] },
        {
            id: data.fieldsId,
            title: 'fields',
            ...(data.collapsed ? { collapsed: true } : {}),
            rows: data.fields.map((f) => ({ id: f.id, text: formatDiagramErField(f), leftPortId: f.leftPortId, rightPortId: f.rightPortId, ...(f.primary ? { bold: true } : {}) }))
        }
    ];
}

/** The markers of a relationship: a crow-foot per end, dashed when it is non-identifying. */
export function erRelationshipAppearance(data: Relationship): Pick<DiagramConnectorRecord, 'sourceDecorator' | 'targetDecorator' | 'strokeDash'> {
    return {
        sourceDecorator: { kind: 'crow-foot', size: 14, cardinality: data.source.cardinality },
        targetDecorator: { kind: 'crow-foot', size: 14, cardinality: data.target.cardinality },
        ...(data.relationship === 'non-identifying' ? { strokeDash: [6, 4] } : {})
    };
}

/** The owned labels of a relationship: its name at the middle and the role of each end. */
export function erRelationshipLabels(id: string, data: Relationship): DiagramLabelRecord[] {
    const labels: DiagramLabelRecord[] = [];

    if (data.name) labels.push({ id: `${id}:name`, text: data.name, position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -12, rotate: 'none' } });

    for (const end of ['source', 'target'] as const) {
        const role = data[end].role;

        if (role) labels.push({ id: `${id}:${end}-role`, text: role, position: { x: 0, y: 0 }, path: { fraction: end === 'source' ? 0.12 : 0.88, offset: 12, rotate: 'none' } });
    }

    return labels;
}

/** The physical ports of the field rows, anchored by the layout of the compartments. */
export function erPorts(compartments: readonly DiagramReadonly<DiagramCompartment>[], width: number, height: number): DiagramPortRecord[] {
    return layoutDiagramCompartments(compartments, width, height).anchors.map((a) => ({ id: a.portId, position: { x: a.position.x, y: a.position.y }, direction: 'both' as const }));
}

/** How many text lines the compartments of an entity draw. */
export function erLineCount(compartments: readonly DiagramReadonly<DiagramCompartment>[]): number {
    return compartments.reduce((n, c) => n + (c.subtitle ? 1 : 0) + (c.title ? 1 : 0) + (c.collapsed ? 0 : c.rows.length), 0);
}

export function createDiagramErNode(data: Entity, placement: { id: string; pageId: string; layerId: string; bounds: DiagramBounds; parentId?: string }): DiagramNodeRecord {
    const compartments = erCompartments(data);

    return {
        id: placement.id,
        pageId: placement.pageId,
        layerId: placement.layerId,
        type: ER_NODE_TYPE,
        bounds: { ...placement.bounds },
        rotation: 0,
        ports: erPorts(compartments, placement.bounds.width, placement.bounds.height),
        labels: [],
        compartments,
        data: { title: data.name || 'Entity' },
        ...(placement.parentId !== undefined ? { parentId: placement.parentId } : {}),
        extensions: { primeuiNotation: erEnvelope(data) as { [key: string]: DiagramJsonValue } }
    };
}

export function createDiagramErRelationship(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: Relationship): DiagramConnectorRecord {
    return {
        id,
        pageId,
        layerId,
        type: 'straight',
        source: structuredClone(source) as DiagramEndpoint,
        target: structuredClone(target) as DiagramEndpoint,
        waypoints: [],
        labels: erRelationshipLabels(id, data),
        ...erRelationshipAppearance(data),
        extensions: { primeuiNotation: erEnvelope(data) as { [key: string]: DiagramJsonValue } }
    };
}

/** Strictly checks entity data against the profile. */
export function checkErEntity(value: unknown, issues: NotationIssues, base = ''): void {
    if (!issues.shape(value, base, ['kind', 'name', 'headerId', 'fieldsId', 'collapsed', 'fields'], ['kind', 'name', 'headerId', 'fieldsId', 'fields'])) return;

    if (value['kind'] !== 'entity') issues.add(base + '/kind', 'Must be entity.');

    issues.text(value['name'], base + '/name', ER_LIMITS.name);

    const seen = new Set<string>();

    for (const key of ['headerId', 'fieldsId'] as const) if (issues.id(value[key], `${base}/${key}`)) issues.unique(seen, value[key] as string, `${base}/${key}`);

    if ('collapsed' in value) issues.bool(value['collapsed'], base + '/collapsed');

    if (!issues.array(value['fields'], base + '/fields', ER_LIMITS.fields)) return;

    value['fields'].forEach((field, i) => {
        const path = `${base}/fields/${i}`;

        if (!issues.shape(field, path, ['id', 'name', 'leftPortId', 'rightPortId', 'datatype', 'default', 'primary', 'foreign', 'unique', 'nullable'], ['id', 'name', 'leftPortId', 'rightPortId', 'nullable'])) return;

        for (const key of ['id', 'leftPortId', 'rightPortId'] as const) if (issues.id(field[key], `${path}/${key}`)) issues.unique(seen, field[key] as string, `${path}/${key}`);

        issues.text(field['name'], path + '/name', ER_LIMITS.name);

        for (const key of ['datatype', 'default'] as const) if (key in field) issues.text(field[key], `${path}/${key}`, ER_LIMITS.text);

        for (const key of ['primary', 'foreign', 'unique', 'nullable'] as const) if (key in field) issues.bool(field[key], `${path}/${key}`);

        if (field['primary'] === true && field['nullable'] === true) issues.add(path + '/nullable', 'A primary key field cannot be nullable.');
    });
}

/** Strictly checks relationship data. */
export function checkErRelationship(value: unknown, issues: NotationIssues, base = ''): void {
    if (!issues.shape(value, base, ['kind', 'relationship', 'name', 'source', 'target'], ['kind', 'relationship', 'source', 'target'])) return;

    if (value['kind'] !== 'relationship') issues.add(base + '/kind', 'Must be relationship.');

    issues.oneOf(value['relationship'], base + '/relationship', ['identifying', 'non-identifying']);

    if ('name' in value) issues.text(value['name'], base + '/name', ER_LIMITS.name);

    for (const end of ['source', 'target'] as const) {
        const path = `${base}/${end}`;

        if (!issues.shape(value[end], path, ['cardinality', 'role'], ['cardinality'])) continue;

        const e = value[end] as Record<string, unknown>;

        issues.oneOf(e['cardinality'], path + '/cardinality', DIAGRAM_ER_CARDINALITIES as readonly DiagramErCardinality[]);

        if ('role' in e) issues.text(e['role'], path + '/role', ER_LIMITS.name);
    }
}

/** The usable ER data of a record, or `undefined`. */
export function readDiagramEr(record: DiagramReadonly<DiagramRecord>): DiagramReadonly<DiagramErData> | undefined {
    const data = readNotationData(record, ER_MODULE_ID, ER_VERSION);

    if (!data) return undefined;

    const issues = new NotationIssues();

    if (data['kind'] === 'relationship') checkErRelationship(data, issues);
    else checkErEntity(data, issues);

    return issues.list.length ? undefined : (data as unknown as DiagramReadonly<DiagramErData>);
}
