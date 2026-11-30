/**
 * Factories of the Activity profile: portable records whose metadata and presentation (symbol, pin ports, labels, decorators) agree. They
 * construct records; they never commit an edit.
 *
 * @module diagram/core/activity-factory
 */
import type {
    DiagramActivityAnnotation,
    DiagramActivityExceptionHandler,
    DiagramActivityFlow,
    DiagramActivityNode,
    DiagramActivityRelation,
    DiagramBounds,
    DiagramConnectorRecord,
    DiagramEndpoint,
    DiagramLabelRecord,
    DiagramNodeRecord,
    DiagramPage,
    DiagramPortRecord,
    DiagramReadonly
} from '@openng/optimus-ui/types/diagram';
import { ACTIVITY_PIN_SIZE, activityEnvelope, activityFlowText, activityInnerPortId, activityInterior, activityNodeText, activityPortId, activityRelationText, activitySymbolId } from './activity-model';

type Node = DiagramReadonly<DiagramActivityNode>;
type Pin = DiagramReadonly<Extract<DiagramActivityNode, { kind: 'pin' }>>;

export interface ActivityPlacement {
    id: string;
    pageId: string;
    layerId: string;
    bounds: DiagramBounds;
    parentId?: string;
}

const LABEL_FONT = 12;
const GLYPH = 0.56;

/** The page that is the identity of an Activity, with its version-1 envelope. */
export function createDiagramActivityPage(id: string, name: string): DiagramPage {
    return { id, name, extensions: { primeuiNotation: activityEnvelope({ kind: 'activity', name }) } };
}

/** The ports of a pin: the outer one and, on a structured owner, the inner one with the reverse direction. */
export function activityPinPorts(d: Pin): DiagramPortRecord[] {
    const outward = d.direction === 'output';
    const common = { ...(d.capacity !== undefined ? { capacity: d.capacity } : {}), ...(d.connectionType !== undefined ? { connectionType: d.connectionType } : {}) };
    const outer: DiagramPortRecord = { id: d.portId, mode: 'dynamic', position: { x: outward ? 1 : 0, y: 0.5 }, direction: outward ? 'out' : 'in', ...common };

    if (d.innerPortId === undefined) return [outer];

    return [outer, { id: d.innerPortId, mode: 'dynamic', position: { x: outward ? 0 : 1, y: 0.5 }, direction: outward ? 'in' : 'out', ...common }];
}

/** The outer port of a pin. */
export function activityPinPort(d: Pin): DiagramPortRecord {
    return activityPinPorts(d)[0];
}

/** Breaks `text` on spaces so no line is longer than `chars` characters, keeping its own line breaks. */
export function wrapActivityText(text: string, chars: number): string {
    const limit = Math.max(6, Math.floor(chars));

    return text
        .split('\n')
        .map((line) => {
            const out: string[] = [];
            let current = '';

            for (const word of line.split(' ')) {
                if (current && (current + ' ' + word).length > limit) {
                    out.push(current);
                    current = word;
                } else current = current ? current + ' ' + word : word;
            }

            out.push(current);

            return out.join('\n');
        })
        .join('\n');
}

/** The usable width of the shape for interior text, in node units. */
function usableWidth(d: Node, width: number): number {
    switch (d.kind) {
        case 'action':
            return width - 40;

        case 'sendSignal':
            return width - 70;

        case 'acceptEvent':
            return width - 80;

        case 'note':
            return width - 50;

        default:
            return width - 24;
    }
}

/** Where the name of a node is anchored, node-local, and how it is aligned. Interior text is centered in the body and ignores this. */
export function activityNamePosition(data: Node, bounds: DiagramReadonly<DiagramBounds>): { x: number; y: number } {
    const { width, height } = bounds;

    switch (data.kind) {
        case 'pin':
            return { x: width / 2, y: height + 3 };

        case 'structured':
            return { x: width / 2, y: 22 };

        case 'partition':
            return data.orientation === 'vertical' ? { x: 14, y: height / 2 } : { x: width / 2, y: 14 };

        default:
            return { x: width / 2, y: height + 4 };
    }
}

function nodeLabel(data: Node, bounds: DiagramReadonly<DiagramBounds>, id: string): DiagramLabelRecord {
    const font = { size: data.kind === 'pin' ? 11 : LABEL_FONT };
    const raw = activityNodeText(data);

    if (activityInterior(data)) {
        const text = wrapActivityText(raw, usableWidth(data, bounds.width) / (LABEL_FONT * GLYPH));

        return { id, text, position: { x: bounds.width / 2, y: bounds.height / 2 }, layout: 'centered-inside', align: 'center', verticalAlign: 'middle', font };
    }

    const at = activityNamePosition(data, bounds);
    const base: DiagramLabelRecord = { id, text: raw, position: at, align: 'center', verticalAlign: data.kind === 'structured' || data.kind === 'partition' ? 'middle' : 'top', font };

    if (data.kind === 'partition' && data.orientation === 'vertical') base.rotation = -90;

    return base;
}

/** The labels of a node: its text, anchored for its kind. Pins keep the width of their name, nothing wraps. */
export function activityNodeLabels(data: Node, bounds: DiagramReadonly<DiagramBounds>, id: string): DiagramLabelRecord[] {
    return [nodeLabel(data, bounds, `${id}:label`)];
}

/** Creates the record of a node. It carries the symbol, the pin ports, the owned label and the envelope. */
export function createDiagramActivityNode(data: Node, placement: ActivityPlacement | DiagramReadonly<ActivityPlacement>): DiagramNodeRecord {
    const { id, pageId, layerId } = placement;
    const bounds = data.kind === 'pin' ? { x: placement.bounds.x, y: placement.bounds.y, width: ACTIVITY_PIN_SIZE, height: ACTIVITY_PIN_SIZE } : { ...placement.bounds };
    const node: DiagramNodeRecord = {
        id,
        pageId,
        layerId,
        type: 'symbol',
        bounds,
        rotation: 0,
        ports: data.kind === 'pin' ? activityPinPorts(data) : [],
        labels: activityNodeLabels(data, bounds, id),
        extensions: { primeuiSymbol: { id: activitySymbolId(data) }, primeuiNotation: activityEnvelope(data) as never }
    };

    if (placement.parentId !== undefined) node.parentId = placement.parentId;

    if (data.kind === 'pin') node.attachment = { nodeId: data.ownerActionId, side: data.direction === 'input' ? 'left' : 'right', offset: 0.5 };

    if (data.kind === 'structured') node.container = { sizing: 'fixed' };

    return node;
}

/** The appearance of a control or object flow: an open arrowhead on the target. */
export function activityFlowAppearance(): Pick<DiagramConnectorRecord, 'sourceDecorator' | 'targetDecorator' | 'strokeDash'> {
    return { targetDecorator: { kind: 'open-arrow', size: 12 } };
}

/** The appearance of a handler (a line with a lightning box at its middle) or an annotation (a dotted line). */
export function activityRelationAppearance(kind: DiagramActivityRelation['kind']): Pick<DiagramConnectorRecord, 'sourceDecorator' | 'targetDecorator' | 'strokeDash' | 'midpointAdornment'> {
    if (kind === 'exceptionHandler') {
        return {
            midpointAdornment: {
                outline: [
                    { x: -18, y: -11 },
                    { x: 18, y: -11 },
                    { x: 18, y: 11 },
                    { x: -18, y: 11 }
                ],
                strokes: [
                    [
                        { x: -12, y: 5 },
                        { x: -4, y: -5 },
                        { x: 4, y: 5 },
                        { x: 12, y: -5 }
                    ]
                ],
                fill: 'surface'
            }
        };
    }

    if (kind === 'annotation') return { strokeDash: [2, 5] };

    return activityFlowAppearance();
}

function connectorLabels(id: string, text: string): DiagramLabelRecord[] {
    return text ? [{ id: `${id}:label`, text, position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -14, rotate: 'none' }, align: 'center', verticalAlign: 'middle', font: { size: LABEL_FONT } }] : [];
}

/** The owned labels of a flow, handler or annotation. */
export function activityRelationLabels(id: string, data: DiagramReadonly<DiagramActivityRelation>): DiagramLabelRecord[] {
    return connectorLabels(
        id,
        data.kind === 'controlFlow' || data.kind === 'objectFlow' ? activityFlowText(data as DiagramReadonly<DiagramActivityFlow>) : activityRelationText(data as DiagramReadonly<DiagramActivityExceptionHandler | DiagramActivityAnnotation>)
    );
}

function relation(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: DiagramReadonly<DiagramActivityRelation>): DiagramConnectorRecord {
    const appearance = data.kind === 'controlFlow' || data.kind === 'objectFlow' ? activityFlowAppearance() : activityRelationAppearance(data.kind);
    const connector: DiagramConnectorRecord = {
        id,
        pageId,
        layerId,
        type: 'straight',
        source: JSON.parse(JSON.stringify(source)),
        target: JSON.parse(JSON.stringify(target)),
        waypoints: [],
        labels: activityRelationLabels(id, data),
        ...JSON.parse(JSON.stringify(appearance)),
        extensions: { primeuiNotation: activityEnvelope(data) as never }
    };

    return connector;
}

/** Creates a control or object flow. The record belongs to the structured scope that owns it. */
export function createDiagramActivityFlow(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: DiagramReadonly<DiagramActivityFlow>): DiagramConnectorRecord {
    const record = relation(id, pageId, layerId, source, target, data);

    if (data.scopeId !== data.activityId) record.parentId = data.scopeId;

    return record;
}

/** Creates an exception handler or an annotation. */
export function createDiagramActivityRelation(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: DiagramReadonly<DiagramActivityExceptionHandler | DiagramActivityAnnotation>): DiagramConnectorRecord {
    const record = relation(id, pageId, layerId, source, target, data);

    if (data.scopeId !== data.activityId) record.parentId = data.scopeId;

    return record;
}

export { activityPortId, activityInnerPortId };
