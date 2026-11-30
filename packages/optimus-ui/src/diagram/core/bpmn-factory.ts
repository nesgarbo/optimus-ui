/**
 * Builders of the BPMN notation: symbol ids and definitions, the standard library and palette, nodes and flows with their materialized
 * appearance. Factories construct records only; they never commit anything or authorize an edit.
 *
 * @module diagram/core/bpmn-factory
 */
import type {
    DiagramBpmnDataCatalog,
    DiagramBpmnFlow,
    DiagramBpmnNode,
    DiagramConnectorRecord,
    DiagramLabelRecord,
    DiagramModel,
    DiagramNodeRecord,
    DiagramPaletteModel,
    DiagramReadonly,
    DiagramSymbolCreation,
    DiagramSymbolDefinition,
    DiagramSymbolGraphic,
    DiagramSymbolPort
} from '@openng/optimus-ui/types/diagram';
import { bpmnActivityBody, bpmnActivityMarkers, bpmnAnnotationGraphics, bpmnBoundaryGraphics, bpmnDataGraphics, bpmnEventGraphics, bpmnGatewayGraphics, bpmnGroupGraphics, bpmnParticipantGraphics, bpmnStoreGraphics, bpmnTaskIcon } from './bpmn-art';
import { BPMN_BOUNDARY_TRIGGERS, BPMN_EVENT_TRIGGERS, BPMN_GATEWAYS, BPMN_SUBPROCESSES, BPMN_TASKS, bpmnClean, bpmnDataPresentation, bpmnEnvelope, bpmnGroupLabel, diagramBpmnDataCatalog, diagramBpmnProfiles, readBpmnNode } from './bpmn-model';
import { diagramAttachmentBounds } from './attachment';
import { createDiagramSymbolNode } from './symbols';

type Node = DiagramReadonly<DiagramBpmnNode>;
type Event = Extract<DiagramBpmnNode, { kind: 'event' }>;

const sideKeys = ['top', 'right', 'bottom', 'left'] as const;

function ports(w: number, h: number): DiagramSymbolPort[] {
    return [
        { key: 'top', position: { x: w / 2, y: 0 } },
        { key: 'right', position: { x: w, y: h / 2 } },
        { key: 'bottom', position: { x: w / 2, y: h } },
        { key: 'left', position: { x: 0, y: h / 2 } }
    ];
}

function loopMarker(loop: { kind: string; sequential?: boolean } | undefined): 'standard' | 'sequential' | 'parallel' | undefined {
    return loop ? (loop.kind === 'standard' ? 'standard' : loop.sequential ? 'sequential' : 'parallel') : undefined;
}

const LOOP_SUFFIX = { standard: '.loop', sequential: '.seq', parallel: '.par' } as const;

/** The marker suffix of an activity symbol ID: loop kind, then compensation. */
function activitySuffix(d: Node): string {
    if (d.kind !== 'task' && d.kind !== 'call' && d.kind !== 'subprocess') return '';

    const loop = loopMarker(d.loop);

    return `${loop && !(d.kind === 'subprocess' && d.subprocess === 'event') ? LOOP_SUFFIX[loop] : ''}${d.isForCompensation ? '.comp' : ''}`;
}

const nonInterrupting = (d: Node): boolean => (d.kind === 'event' && d.position === 'start' && d.interrupting === false) || (d.kind === 'boundary' && !d.interrupting);

/** The symbol ID that draws a profile. `start` is the Start event shown inside a collapsed event subprocess; `collection` marks a collection data node. */
export function bpmnSymbolId(data: DiagramReadonly<DiagramBpmnNode>, start?: DiagramReadonly<Event>, collection?: boolean): string {
    const d = data as Node;

    switch (d.kind) {
        case 'event':
            return `bpmn.event.${d.position}.${d.trigger}${nonInterrupting(d) ? '.ni' : ''}`;

        case 'boundary':
            return `bpmn.boundary.${d.trigger}${nonInterrupting(d) ? '.ni' : ''}`;

        case 'task':
            return `bpmn.task.${d.task}${activitySuffix(d)}`;

        case 'call':
            return `bpmn.call${activitySuffix(d)}`;

        case 'subprocess': {
            const marker = d.collapsed && d.subprocess === 'event' && start ? `.start-${start.trigger}${nonInterrupting(start as Node) ? '.ni' : ''}` : '';

            return `bpmn.subprocess.${d.subprocess}.${d.collapsed ? 'collapsed' : 'expanded'}${activitySuffix(d)}${marker}`;
        }

        case 'gateway':
            return d.gateway === 'eventBased' ? `bpmn.gateway.eventBased${d.instantiate ? `.instantiate${d.eventGatewayType === 'parallel' ? '.parallel' : ''}` : ''}` : `bpmn.gateway.${d.gateway}`;

        case 'dataReference':
            return d.dataKind === 'store' ? 'bpmn.data.store' : `bpmn.data.object${collection ? '.collection' : ''}`;

        case 'dataInput':
            return `bpmn.data.input${collection ? '.collection' : ''}`;

        case 'dataOutput':
            return `bpmn.data.output${collection ? '.collection' : ''}`;

        case 'group':
            return 'bpmn.group';

        case 'annotation':
            return 'bpmn.annotation';

        case 'participant':
            return 'bpmn.participant';
    }
}

const SIZES: Record<string, [number, number]> = {
    event: [40, 40],
    boundary: [40, 40],
    task: [140, 80],
    call: [140, 80],
    collapsed: [140, 80],
    expanded: [360, 200],
    gateway: [50, 50],
    object: [36, 50],
    store: [50, 50],
    group: [200, 120],
    annotation: [140, 60],
    participant: [600, 200]
};

const TITLES: Record<string, string> = {
    none: 'None',
    user: 'User',
    service: 'Service',
    send: 'Send',
    receive: 'Receive',
    manual: 'Manual',
    script: 'Script',
    businessRule: 'Business rule',
    exclusive: 'Exclusive',
    inclusive: 'Inclusive',
    parallel: 'Parallel',
    complex: 'Complex',
    eventBased: 'Event-based'
};
const title = (s: string): string => TITLES[s] ?? s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const POSITION_NAMES = { start: 'Start', intermediateCatch: 'Catch', intermediateThrow: 'Throw', end: 'End' } as const;

/** Original portable vector primitives; no copied artwork or framework rendering dependency. */
export function createDiagramBpmnSymbol(data: DiagramReadonly<DiagramBpmnNode>, start?: DiagramReadonly<Event>, collection?: boolean): DiagramSymbolDefinition {
    const d = data as Node;
    const id = bpmnSymbolId(d, start, collection);
    let graphics: DiagramSymbolGraphic[];
    let size: [number, number];
    let name: string;
    let category: string;
    let boundary: DiagramSymbolDefinition['boundary'] = 'rectangle';

    switch (d.kind) {
        case 'event':
            size = SIZES['event'];
            graphics = bpmnEventGraphics({ position: d.position, trigger: d.trigger, nonInterrupting: nonInterrupting(d) }, 20, 20, 18);
            name = `${POSITION_NAMES[d.position]} ${title(d.trigger)} event${nonInterrupting(d) ? ' (non-interrupting)' : ''}`;
            category = 'Events';
            boundary = 'ellipse';
            break;

        case 'boundary':
            size = SIZES['boundary'];
            graphics = bpmnBoundaryGraphics(d.trigger, d.interrupting);
            name = `${title(d.trigger)} boundary event${d.interrupting ? '' : ' (non-interrupting)'}`;
            category = 'Events';
            boundary = 'ellipse';
            break;

        case 'task': {
            size = SIZES['task'];
            graphics = [...bpmnActivityBody(size[0], size[1], {}), ...bpmnTaskIcon(d.task), ...bpmnActivityMarkers(size[0], size[1], { loop: loopMarker(d.loop), compensation: d.isForCompensation })];
            name = `${title(d.task)} task`;
            category = 'Activities';
            break;
        }

        case 'call':
            size = SIZES['call'];
            graphics = [...bpmnActivityBody(size[0], size[1], { call: true }), ...bpmnActivityMarkers(size[0], size[1], { loop: loopMarker(d.loop), compensation: d.isForCompensation, collapsed: true })];
            name = 'Call activity';
            category = 'Activities';
            break;

        case 'subprocess': {
            size = SIZES[d.collapsed ? 'collapsed' : 'expanded'];
            graphics = bpmnActivityBody(size[0], size[1], { event: d.subprocess === 'event', transaction: d.subprocess === 'transaction' });

            if (d.collapsed && start && d.subprocess === 'event') graphics.push(...bpmnEventGraphics({ position: 'start', trigger: start.trigger, nonInterrupting: nonInterrupting(start as Node) }, 24, 22, 11, 'start-'));

            graphics.push(...bpmnActivityMarkers(size[0], size[1], { loop: d.subprocess === 'event' ? undefined : loopMarker(d.loop), compensation: d.isForCompensation, adHoc: d.subprocess === 'adHoc', collapsed: d.collapsed }));
            name = `${d.collapsed ? 'Collapsed' : 'Expanded'} ${title(d.subprocess).toLowerCase()} subprocess`;
            category = 'Activities';
            break;
        }

        case 'gateway':
            size = SIZES['gateway'];
            graphics = bpmnGatewayGraphics({ gateway: d.gateway, instantiate: d.gateway === 'eventBased' ? d.instantiate : undefined, eventGatewayType: d.gateway === 'eventBased' ? d.eventGatewayType : undefined });
            name = `${title(d.gateway)} gateway${d.gateway === 'eventBased' && d.instantiate ? ` (${d.eventGatewayType === 'parallel' ? 'parallel ' : ''}instantiating)` : ''}`;
            category = 'Gateways';
            boundary = 'diamond';
            break;

        case 'dataReference':
            size = SIZES[d.dataKind === 'store' ? 'store' : 'object'];
            graphics = d.dataKind === 'store' ? bpmnStoreGraphics() : bpmnDataGraphics('object', collection === true);
            name = d.dataKind === 'store' ? 'Data store reference' : collection ? 'Data object collection' : 'Data object reference';
            category = 'Data';
            break;

        case 'dataInput':
        case 'dataOutput':
            size = SIZES['object'];
            graphics = bpmnDataGraphics(d.kind === 'dataInput' ? 'input' : 'output', collection === true);
            name = d.kind === 'dataInput' ? 'Process data input' : 'Process data output';
            category = 'Data';
            break;

        case 'group':
            size = SIZES['group'];
            graphics = bpmnGroupGraphics(size[0], size[1]);
            name = 'Group';
            category = 'Artifacts';
            break;

        case 'annotation':
            size = SIZES['annotation'];
            graphics = bpmnAnnotationGraphics(size[0], size[1]);
            name = 'Text annotation';
            category = 'Artifacts';
            break;

        case 'participant':
            size = SIZES['participant'];
            graphics = bpmnParticipantGraphics(size[0], size[1]);
            name = 'Participant';
            category = 'Collaboration';
            break;
    }

    return { id, name, description: `${name} of the BPMN descriptive profile.`, category, width: size[0], height: size[1], boundary, graphics, ports: ports(size[0], size[1]) };
}

let standard: Map<string, DiagramSymbolDefinition> | undefined;

function standardSymbols(): Map<string, DiagramSymbolDefinition> {
    if (standard) return standard;

    const map = new Map<string, DiagramSymbolDefinition>();
    const scope = { processId: 'p', scopeId: 'p' };
    const add = (data: DiagramBpmnNode, start?: Event, collection?: boolean) => {
        const symbol = createDiagramBpmnSymbol(data, start, collection);

        if (!map.has(symbol.id)) map.set(symbol.id, symbol);
    };

    for (const position of Object.keys(BPMN_EVENT_TRIGGERS) as (keyof typeof BPMN_EVENT_TRIGGERS)[]) {
        for (const trigger of BPMN_EVENT_TRIGGERS[position]) {
            add({ ...scope, kind: 'event', position, trigger } as DiagramBpmnNode);

            if (position === 'start' && trigger !== 'none') add({ ...scope, kind: 'event', position, trigger, interrupting: false } as DiagramBpmnNode);
        }
    }

    for (const trigger of BPMN_BOUNDARY_TRIGGERS) {
        add({ ...scope, kind: 'boundary', trigger, attachedToId: 'h', interrupting: true });
        add({ ...scope, kind: 'boundary', trigger, attachedToId: 'h', interrupting: false });
    }

    const loops = [undefined, { kind: 'standard' as const }, { kind: 'multiInstance' as const, sequential: true }, { kind: 'multiInstance' as const }];

    for (const loop of loops) {
        for (const isForCompensation of [false, true]) {
            for (const task of BPMN_TASKS) add({ ...scope, kind: 'task', task, ...(loop ? { loop } : {}), ...(isForCompensation ? { isForCompensation } : {}) });

            add({ ...scope, kind: 'call', ...(loop ? { loop } : {}), ...(isForCompensation ? { isForCompensation } : {}) });

            for (const subprocess of BPMN_SUBPROCESSES) {
                for (const collapsed of [false, true]) add({ ...scope, kind: 'subprocess', subprocess, collapsed, ...(loop ? { loop } : {}), ...(isForCompensation ? { isForCompensation } : {}) });
            }
        }
    }

    for (const gateway of BPMN_GATEWAYS) add({ ...scope, kind: 'gateway', gateway } as DiagramBpmnNode);

    add({ ...scope, kind: 'gateway', gateway: 'eventBased', instantiate: true });
    add({ ...scope, kind: 'gateway', gateway: 'eventBased', instantiate: true, eventGatewayType: 'parallel' });
    add({ ...scope, kind: 'dataReference', dataKind: 'object' });
    add({ ...scope, kind: 'dataReference', dataKind: 'object' }, undefined, true);
    add({ ...scope, kind: 'dataReference', dataKind: 'store' });
    add({ ...scope, kind: 'dataInput' });
    add({ ...scope, kind: 'dataInput' }, undefined, true);
    add({ ...scope, kind: 'dataOutput' });
    add({ ...scope, kind: 'dataOutput' }, undefined, true);
    add({ ...scope, kind: 'group' });
    add({ ...scope, kind: 'annotation' });
    add({ ...scope, kind: 'participant' });

    return (standard = map);
}

/** The standard BPMN symbols: every event, activity, gateway, data and artifact variant. Register them in the root's symbol registry. */
export function createDiagramBpmnLibrary(): { id: string; name: string; symbols: DiagramSymbolDefinition[] } {
    return { id: 'bpmn', name: 'BPMN', symbols: [...standardSymbols().values()] };
}

// ---- nodes -------------------------------------------------------------------------------------------------------------

/** Wraps a title at word boundaries so it fits `chars` characters per line. Explicit new lines are kept. */
export function bpmnWrapTitle(text: string, chars: number): string {
    return text
        .split('\n')
        .map((line) => {
            const out: string[] = [];
            let current = '';

            for (const word of line.split(/\s+/).filter(Boolean)) {
                if (current && (current + ' ' + word).length > chars) {
                    out.push(current);
                    current = word;
                } else current = current ? `${current} ${word}` : word;
            }

            out.push(current);

            return out.join('\n');
        })
        .join('\n');
}

const FONT = { size: 13 } as const;

/** The title label of a node: inside tasks and collapsed subprocesses, in the header of expanded ones, below everything else. */
export function bpmnLabel(d: Node, id: string, text: string, width: number, height: number): DiagramLabelRecord[] {
    if (!text) return [];

    const base = { id: `${id}:label`, text, font: FONT } as const;

    switch (d.kind) {
        case 'task':
        case 'call':
            return [{ ...base, text: bpmnWrapTitle(text, Math.max(6, Math.floor((width - 44) / 7))), position: { x: width / 2, y: height / 2 }, layout: 'centered-inside', align: 'center', verticalAlign: 'middle', stacking: 'owner' }];

        case 'subprocess':
            return d.collapsed
                ? [{ ...base, text: bpmnWrapTitle(text, Math.max(6, Math.floor((width - 24) / 7))), position: { x: width / 2, y: height / 2 - 6 }, layout: 'centered-inside', align: 'center', verticalAlign: 'middle', stacking: 'owner' }]
                : [{ ...base, position: { x: 16, y: 10 }, align: 'start', verticalAlign: 'top' }];

        case 'group':
            return [{ ...base, position: { x: 14, y: 10 }, align: 'start', verticalAlign: 'top' }];

        case 'annotation':
            return [{ ...base, position: { x: 20, y: height / 2 }, align: 'start', verticalAlign: 'middle' }];

        case 'participant':
            return [{ ...base, position: { x: 16, y: height / 2 }, align: 'center', verticalAlign: 'middle', rotation: -90 }];

        default:
            return [{ ...base, position: { x: width / 2, y: height + 6 }, align: 'center', verticalAlign: 'top' }];
    }
}

/** The Start event of an event subprocess, when it has exactly one. */
function startOf(model: DiagramReadonly<DiagramModel> | undefined, id: string): DiagramReadonly<Event> | undefined {
    if (!model) return undefined;

    const starts = model.nodes
        .filter((n) => n.parentId === id)
        .map(readBpmnNode)
        .filter((d): d is DiagramReadonly<Event> => d?.kind === 'event' && d.position === 'start');

    return starts.length === 1 ? starts[0] : undefined;
}

function catalogOf(model: DiagramReadonly<DiagramModel> | undefined, pageId: string): DiagramReadonly<DiagramBpmnDataCatalog> | undefined {
    return model ? diagramBpmnDataCatalog(model, pageId) : undefined;
}

/** What the visual name and collection marker of a node derive from. Data nodes read the page catalog; groups read the category catalog. */
export function bpmnDerived(d: Node, model: DiagramReadonly<DiagramModel> | undefined, pageId: string, fallbackName: string): { name: string; collection: boolean } {
    if (d.kind === 'dataReference' || d.kind === 'dataInput' || d.kind === 'dataOutput') {
        const shown = bpmnDataPresentation(d, catalogOf(model, pageId));

        return { name: shown?.name || (d.kind === 'dataReference' ? '' : fallbackName), collection: shown?.collection ?? false };
    }

    if (d.kind === 'group') {
        const label = bpmnGroupLabel(model, pageId, d.categoryValueId);

        return { name: label || fallbackName, collection: false };
    }

    return { name: fallbackName, collection: false };
}

/** The symbol, label and geometry fields of a node profile, for a node record to be built or refreshed. */
export function bpmnVisuals(d: Node, id: string, pageId: string, name: string, bounds: { width: number; height: number }, model?: DiagramReadonly<DiagramModel>) {
    const derived = bpmnDerived(d, model, pageId, name);
    const symbolId = bpmnSymbolId(d, d.kind === 'subprocess' ? startOf(model, id) : undefined, derived.collection);
    const definition = createDiagramBpmnSymbol(d, d.kind === 'subprocess' ? startOf(model, id) : undefined, derived.collection);

    return { derived, symbolId, definition, embedded: !standardSymbols().has(symbolId), labels: bpmnLabel(d, id, derived.name, bounds.width, bounds.height) };
}

/** A node of the BPMN notation: a symbol node with its envelope, title and container. Pass the model to resolve catalog-derived names. */
export function createDiagramBpmnNode(data: DiagramBpmnNode, creation: Omit<DiagramSymbolCreation, 'config'>, name = '', model?: DiagramReadonly<DiagramModel>): DiagramNodeRecord {
    const d = bpmnClean(data) as Node;
    const visuals = bpmnVisuals(d, creation.id, creation.pageId, name, creation.bounds, model);
    let bounds = { ...creation.bounds };
    let parentId = creation.parentId;
    let attachment: DiagramNodeRecord['attachment'];

    if (d.kind === 'boundary') {
        const host = model?.nodes.find((n) => n.id === d.attachedToId);
        const side = 'bottom';
        const offset = 0.75;

        parentId = d.attachedToId;
        attachment = { nodeId: d.attachedToId, side, offset };

        if (host) bounds = diagramAttachmentBounds(host.bounds, side, offset, { width: bounds.width, height: bounds.height });
    }

    const node = createDiagramSymbolNode(visuals.definition, { ...creation, bounds, ...(parentId !== undefined ? { parentId } : {}) });
    const next: DiagramNodeRecord = { ...node, labels: visuals.labels.map((l) => ({ ...l })), extensions: { ...(node.extensions ?? {}), primeuiNotation: bpmnEnvelope(d as DiagramBpmnNode) } };

    if (visuals.embedded) next.extensions = { ...next.extensions, primeuiEmbeddedSymbol: visuals.definition as never };

    if (attachment) next.attachment = attachment;

    if (d.kind === 'subprocess') next.container = d.collapsed ? { sizing: 'fixed', collapsed: true } : { sizing: 'fixed' };

    if (d.kind === 'group') next.frame = true;

    return next;
}

// ---- flows -------------------------------------------------------------------------------------------------------------

/** The decorators, dash and adornment a flow is drawn with. */
export function bpmnFlowAppearance(data: DiagramReadonly<DiagramBpmnFlow>, source?: DiagramReadonly<DiagramBpmnNode>, flowId?: string): Pick<DiagramConnectorRecord, 'strokeDash' | 'sourceDecorator' | 'targetDecorator' | 'midpointAdornment'> {
    switch (data.kind) {
        case 'sequence': {
            const out: Pick<DiagramConnectorRecord, 'strokeDash' | 'sourceDecorator' | 'targetDecorator'> = { targetDecorator: { kind: 'arrow', size: 10 } };

            if (source && flowId !== undefined && source.defaultFlowId === flowId) out.sourceDecorator = { kind: 'slash', size: 12 };
            else if (data.condition !== undefined && source && source.kind !== 'gateway') out.sourceDecorator = { kind: 'hollow-diamond', size: 12 };

            return out;
        }

        case 'association':
            return { strokeDash: [2, 4], ...(data.direction !== 'none' ? { targetDecorator: { kind: 'open-arrow' as const, size: 9 } } : {}), ...(data.direction === 'both' ? { sourceDecorator: { kind: 'open-arrow' as const, size: 9 } } : {}) };

        case 'message':
            return {
                strokeDash: [8, 5],
                sourceDecorator: { kind: 'open-circle', size: 8 },
                targetDecorator: { kind: 'hollow-triangle', size: 11 },
                ...(data.messageVisibleKind
                    ? {
                          midpointAdornment: {
                              outline: [
                                  { x: -10, y: -7 },
                                  { x: 10, y: -7 },
                                  { x: 10, y: 7 },
                                  { x: -10, y: 7 }
                              ],
                              strokes: [
                                  [
                                      { x: -10, y: -7 },
                                      { x: 0, y: 1 },
                                      { x: 10, y: -7 }
                                  ]
                              ],
                              fill: data.messageVisibleKind === 'initiating' ? ('surface' as const) : ('muted' as const)
                          }
                      }
                    : {})
            };

        case 'dataAssociation':
            return { strokeDash: [1, 4], targetDecorator: { kind: 'open-arrow', size: 9 } };
    }
}

/** Builds the connector of a flow between two existing nodes, with its envelope and appearance. */
export function createDiagramBpmnFlow(model: DiagramReadonly<DiagramModel>, id: string, sourceId: string, targetId: string, data: DiagramBpmnFlow): DiagramConnectorRecord {
    const source = model.nodes.find((n) => n.id === sourceId);
    const target = model.nodes.find((n) => n.id === targetId);

    if (!source || !target) throw new Error('A BPMN flow needs two existing nodes.');

    const sourceData = readBpmnNode(source);
    const scope = model.nodes.find((n) => n.id === data.scopeId);
    const clean = bpmnClean(data);
    const record: DiagramConnectorRecord = {
        id,
        pageId: source.pageId,
        layerId: source.layerId,
        type: 'orthogonal',
        source: { kind: 'node', nodeId: sourceId },
        target: { kind: 'node', nodeId: targetId },
        waypoints: [],
        labels: [],
        ...bpmnFlowAppearance(clean, sourceData, id),
        extensions: { primeuiNotation: bpmnEnvelope(clean) }
    };

    if (scope && readBpmnNode(scope)?.kind === 'subprocess') record.parentId = scope.id;

    return record;
}

// ---- palette -----------------------------------------------------------------------------------------------------------

const PALETTE_NAMES = (d: Node): string => createDiagramBpmnSymbol(d).name;

/** The standard profiles as a palette. Items are one-node fragments, so the shared palette remapper carries their semantic payload. */
export function createDiagramBpmnPalette(processId: string): DiagramReadonly<DiagramPaletteModel> {
    const symbols = new Map<string, DiagramSymbolDefinition>();
    const items: DiagramPaletteModel['items'] = [];

    for (const profile of diagramBpmnProfiles(processId)) {
        const d = profile as Node;
        const symbol = createDiagramBpmnSymbol(d);
        const [w, h] = [symbol.width, symbol.height];
        const node = createDiagramBpmnNode(profile, { id: 'item', pageId: processId, layerId: 'palette', bounds: { x: 0, y: 0, width: w, height: h } }, '');
        const itemId = symbol.id;

        if (items.some((i) => i.id === itemId)) continue;

        symbols.set(symbol.id, symbol);
        items.push({
            kind: 'fragment',
            id: itemId,
            name: PALETTE_NAMES(d),
            description: symbol.description,
            category: symbol.category,
            keywords: [
                ...new Set([
                    ...symbol.name
                        .toLowerCase()
                        .split(/[\s()-]+/)
                        .filter(Boolean),
                    symbol.category.toLowerCase(),
                    'bpmn'
                ])
            ],
            fragment: {
                format: 'primeui.diagram.fragment',
                version: 1,
                document: {
                    schemaVersion: 1,
                    id: 'bpmn-palette-item',
                    pages: [{ id: processId, name: 'Process', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
                    layers: [{ id: 'palette', pageId: processId, name: 'Palette' }],
                    nodes: [node],
                    connectors: []
                },
                selectedIds: ['item']
            }
        });
    }

    return { format: 'primeui.diagram.palette', version: 1, id: 'bpmn', name: 'BPMN', items, symbols: [...symbols.values()] } as DiagramReadonly<DiagramPaletteModel>;
}

export { sideKeys as BPMN_SIDE_KEYS };
