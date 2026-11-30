import { computed, Directive, inject, InjectionToken, input, signal } from '@angular/core';
import type { DiagramActivityAnnotation, DiagramActivityData, DiagramActivityExceptionHandler, DiagramActivityFlow, DiagramActivityNode, DiagramActivityTrigger, DiagramEndpoint, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { ACTIVITY_CONTROL_KINDS, DIAGRAM_ACTIVITY_NODE_KINDS, activityGraph, activityHasPins, type ActivityGraph } from '../core/activity-model';
import type { DiagramActivityEditor } from '../core/activity-editor';
import { createDiagramId } from '../core/ids';
import type { DiagramNotationOutcome } from '../core/notation-support';
import { DiagramContextPart } from './ui-base';
import { DiagramActivityRoot } from './ui-activity-root';

type Option = { label: string; value: string };
type Node = DiagramReadonly<DiagramActivityNode>;

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const labelOf = (kind: string): string => kind.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

/** The scope of the inspector sections: the host provides itself under this token, so independently placed sections edit one selection. */
export const DIAGRAM_ACTIVITY_INSPECTOR = new InjectionToken<DiagramActivityInspectorModel>('DIAGRAM_ACTIVITY_INSPECTOR');

/**
 * What the Activity inspector sections edit: the selected node, flow, handler or annotation. Every edit becomes one typed editor call of the
 * semantic root, so permissions, history and approval apply; a setter answers whether the edit was saved, and the control writes the saved
 * value back when it was not.
 */
@Directive({ standalone: true })
export abstract class DiagramActivityInspectorModel extends DiagramContextPart {
    /**
     * The ID of the selected record; bind it to the first selected ID.
     * @group Props
     */
    readonly entityId = input<string | null>(null);

    protected readonly root = inject(DiagramActivityRoot, { optional: true });

    /** Changes when an edit was refused, so the controls show the saved values again. */
    readonly rollback = signal(0);

    readonly readOnly = computed(() => this.diagram.readOnly());
    readonly disabled = computed(() => this.readOnly() || !this.root || this.root.busy());
    readonly feedback = computed(() => this.root?.status() ?? '');
    readonly warnings = computed(() => this.root?.warnings() ?? []);
    readonly warningCount = computed(() => this.warnings().length);

    readonly kinds = DIAGRAM_ACTIVITY_NODE_KINDS;
    readonly kindChoices: Option[] = DIAGRAM_ACTIVITY_NODE_KINDS.map((value) => ({ label: labelOf(value), value }));
    readonly flowChoices: Option[] = [
        { label: 'Control flow', value: 'controlFlow' },
        { label: 'Object flow', value: 'objectFlow' }
    ];
    readonly directionChoices: Option[] = [
        { label: 'Input', value: 'input' },
        { label: 'Output', value: 'output' }
    ];
    readonly triggerChoices: Option[] = [
        { label: 'Signal', value: 'signal' },
        { label: 'Time', value: 'time' },
        { label: 'Change', value: 'change' }
    ];
    readonly orientationChoices: Option[] = [
        { label: 'Horizontal', value: 'horizontal' },
        { label: 'Vertical', value: 'vertical' }
    ];

    readonly graph = computed<ActivityGraph>(() => activityGraph(this.diagram.model()));

    private readonly record = computed(() => {
        const id = this.entityId();

        if (!id) return undefined;

        this.diagram.model();

        return this.diagram.store().getRecord('nodes', id) ?? this.diagram.store().getRecord('connectors', id);
    });

    readonly data = computed<DiagramReadonly<DiagramActivityData> | undefined>(() => {
        const id = this.entityId();

        return id ? (this.graph().nodes.get(id)?.data ?? this.graph().relations.get(id)?.data) : undefined;
    });

    readonly node = computed<Node | undefined>(() => {
        const d = this.data();

        return d && 'kind' in d && (DIAGRAM_ACTIVITY_NODE_KINDS as readonly string[]).includes(d.kind) ? (d as Node) : undefined;
    });
    readonly flow = computed(() => {
        const d = this.data();

        return d?.kind === 'controlFlow' || d?.kind === 'objectFlow' ? (d as DiagramReadonly<DiagramActivityFlow>) : undefined;
    });
    readonly handler = computed(() => (this.data()?.kind === 'exceptionHandler' ? (this.data() as DiagramReadonly<DiagramActivityExceptionHandler>) : undefined));
    readonly annotation = computed(() => (this.data()?.kind === 'annotation' ? (this.data() as DiagramReadonly<DiagramActivityAnnotation>) : undefined));

    readonly nodeLabel = (id: string): string => {
        const d = this.graph().nodes.get(id)?.data;

        return d && 'name' in d && d.name ? d.name : id;
    };

    readonly nodes = computed(() => [...this.graph().nodes.values()].filter((n) => n.data.kind !== 'pin').map((n) => ({ id: n.record.id, name: this.nodeLabel(n.record.id) })));
    readonly noteChoices = computed(() => [...this.graph().nodes.values()].filter((n) => n.data.kind === 'note').map((n) => ({ id: n.record.id, name: this.nodeLabel(n.record.id) })));
    readonly scopeChoices = computed(() => [
        ...[...this.graph().pages].map(([id, name]) => ({ id, name: name || id })),
        ...[...this.graph().nodes.values()].filter((n) => n.data.kind === 'structured').map((n) => ({ id: n.record.id, name: this.nodeLabel(n.record.id) }))
    ]);
    readonly nodeOptionChoices = computed<Option[]>(() => this.nodes().map((n) => ({ label: n.name, value: n.id })));
    readonly noteOptionChoices = computed<Option[]>(() => this.noteChoices().map((n) => ({ label: n.name, value: n.id })));
    readonly scopeOptionChoices = computed<Option[]>(() => this.scopeChoices().map((n) => ({ label: n.name, value: n.id })));

    /** The pin nodes of the selected owner, in order. */
    readonly pins = computed(() => {
        const d = this.node();

        return activityHasPins(d) ? d.pins.map((id) => ({ id, data: this.graph().nodes.get(id)?.data as Extract<DiagramActivityNode, { kind: 'pin' }> | undefined })) : [];
    });

    /** Every pin with an input pin to name in a handler: the exception input choices. */
    readonly pinChoices = computed<Option[]>(() =>
        [...this.graph().nodes.values()]
            .filter((n) => n.data.kind === 'pin')
            .map((n) => ({ label: `${this.nodeLabel((n.data as { ownerActionId: string }).ownerActionId)} · ${n.data.kind === 'pin' ? n.data.name || n.record.id : ''}`, value: n.record.id }))
    );

    /** Flow ends: a node, or one port of a pin. */
    readonly flowBindingChoices = computed<Option[]>(() => {
        const out: Option[] = [];

        for (const { record, data } of this.graph().nodes.values()) {
            if (data.kind === 'partition' || data.kind === 'note') continue;

            if (data.kind === 'pin') {
                const owner = this.nodeLabel(data.ownerActionId);

                out.push({ label: `${owner} · ${data.name || record.id}`, value: `${record.id}|${data.portId}` });

                if (data.innerPortId) out.push({ label: `${owner} · ${data.name || record.id} (inside)`, value: `${record.id}|${data.innerPortId}` });
            } else out.push({ label: this.nodeLabel(record.id), value: record.id });
        }

        return out;
    });

    triggerText = (): string => {
        const d = this.node();

        return d?.kind === 'acceptEvent' ? (d.trigger.kind === 'signal' ? d.trigger.signal : d.trigger.expression) : '';
    };

    relativeTime = (): boolean => {
        const d = this.node();

        return d?.kind === 'acceptEvent' && d.trigger.kind === 'time' ? d.trigger.relative : false;
    };

    /** The ownership of a record in words: its Activity and scope. */
    ownership = (d: DiagramReadonly<DiagramActivityData>): string => {
        if (d.kind === 'activity') return d.name;

        const scope = d.scopeId === d.activityId ? 'Activity' : `${this.nodeLabel(d.scopeId)} (structured)`;

        return `${this.graph().pages.get(d.activityId) ?? d.activityId} · ${scope}`;
    };

    /** The binding key of the actual end of the selected flow. */
    binding = (end: 'source' | 'target'): string => {
        const record = this.record();
        const e = record && 'source' in record ? (record[end] as DiagramReadonly<DiagramEndpoint>) : undefined;

        return e?.kind === 'node' ? (e.portId ? `${e.nodeId}|${e.portId}` : e.nodeId) : '';
    };

    canConvert = (kind: string): boolean => {
        const d = this.node();

        return !!d && (ACTIVITY_CONTROL_KINDS as readonly string[]).includes(d.kind) && (ACTIVITY_CONTROL_KINDS as readonly string[]).includes(kind) && d.kind !== kind;
    };

    // ---- edits -------------------------------------------------------------------------------------------------------

    /** Runs an editor call; true when it was saved. A refused or pending edit asks the controls to show the saved values. */
    protected commit(action: (editor: DiagramActivityEditor) => DiagramNotationOutcome | void): boolean {
        const root = this.root;

        if (!root || this.disabled()) return false;

        const before = this.diagram.store().revision;

        root.run(action);

        const saved = this.diagram.store().revision !== before;

        if (!saved) this.rollback.update((n) => n + 1);

        return saved;
    }

    private edit(mutate: (data: DiagramActivityNode) => void): boolean {
        const node = this.node();
        const id = this.entityId();

        if (!node || !id) return false;

        const next = clone(node) as DiagramActivityNode;

        mutate(next);

        return this.commit((e) => e.update(id, next));
    }

    rename = (name: string): boolean => this.edit((d) => void (d.name = name));

    objectText = (datatype: string, state: string): boolean =>
        this.edit((d) => {
            if (d.kind !== 'object' && d.kind !== 'pin') return;

            if (datatype) d.datatype = datatype;
            else delete d.datatype;

            if (state) d.state = state;
            else delete d.state;
        });

    pinPolicy = (direction: string, connectionType: string, capacity: string): boolean =>
        this.edit((d) => {
            if (d.kind !== 'pin') return;

            d.direction = direction === 'output' ? 'output' : 'input';

            if (connectionType.trim()) d.connectionType = connectionType.trim();
            else delete d.connectionType;

            const n = Number.parseInt(capacity, 10);

            if (Number.isFinite(n) && capacity.trim()) d.capacity = n;
            else delete d.capacity;
        });

    convert = (kind: string): boolean => this.canConvert(kind) && this.edit((d) => void (d.kind = kind as never));

    signalDetails = (signal: string, target: string): boolean =>
        this.edit((d) => {
            if (d.kind === 'sendSignal') {
                d.signal = signal;
                d.target = target;
            }
        });

    eventDetails = (kind: string, text: string, relative: boolean): boolean => {
        const id = this.entityId();
        const trigger: DiagramActivityTrigger = kind === 'signal' ? { kind: 'signal', signal: text } : kind === 'time' ? { kind: 'time', expression: text, relative } : { kind: 'change', expression: text };

        return !!id && this.commit((e) => e.updateEvent(id, trigger));
    };

    partitionDetails = (members: string, parent: string, orientation: string, isDimension: boolean): boolean =>
        this.edit((d) => {
            if (d.kind !== 'partition') return;

            d.members = members
                .split(',')
                .map((m) => m.trim())
                .filter(Boolean);
            d.orientation = orientation === 'vertical' ? 'vertical' : 'horizontal';
            d.isDimension = isDimension;

            if (parent) d.parentPartitionId = parent;
            else delete d.parentPartitionId;
        });

    noteText = (text: string): boolean =>
        this.edit((d) => {
            if (d.kind === 'note') d.text = text;
        });

    moveScope = (scope: string): boolean => {
        const id = this.entityId();

        return !!id && this.commit((e) => e.moveContents([id], scope));
    };

    addPin = (direction: 'input' | 'output'): void => {
        const owner = this.entityId();

        if (!owner) return;

        const used = new Set([...this.graph().nodes.keys(), ...this.graph().relations.keys()]);

        this.commit((e) => e.addPin(owner, createDiagramId(`${owner}:${direction}`, used), direction, direction));
    };

    removePin = (id: string): void => void this.commit((e) => e.removePin(id));

    /** Moves the pin at `index` of the selected owner by `delta` places in its order. */
    move = (index: number, delta: number): void => {
        void this.edit((d) => {
            if (!activityHasPins(d as Node)) return;

            const pins = (d as { pins: string[] }).pins;
            const to = index + delta;

            if (to < 0 || to >= pins.length) return;

            [pins[index], pins[to]] = [pins[to], pins[index]];
        });
    };

    handlerDetails = (protectedNodeId: string, handlerBodyId: string, exceptionInputId: string, types: string, name: string): boolean => {
        const h = this.handler();
        const id = this.entityId();

        if (!h || !id) return false;

        const data: DiagramActivityExceptionHandler = {
            kind: 'exceptionHandler',
            activityId: h.activityId,
            scopeId: h.scopeId,
            protectedNodeId,
            handlerBodyId,
            exceptionInputId,
            exceptionTypes: types
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            ...(name ? { name } : {})
        };

        return this.commit((e) => e.updateHandler(id, data));
    };

    annotationDetails = (note: string, target: string, name: string): boolean => {
        const a = this.annotation();
        const id = this.entityId();

        if (!a || !id) return false;

        const data: DiagramActivityAnnotation = { kind: 'annotation', activityId: a.activityId, scopeId: a.scopeId, ...(name ? { name } : {}) };

        return this.commit((e) => e.updateAnnotation(id, data, { source: { kind: 'node', nodeId: note }, target: { kind: 'node', nodeId: target } }));
    };

    applyFlow = (kind: string, name: string, guard: string, supplemental: boolean, source: string, target: string): boolean => {
        const f = this.flow();
        const id = this.entityId();

        if (!f || !id) return false;

        const data: DiagramActivityFlow = {
            kind: kind === 'objectFlow' ? 'objectFlow' : 'controlFlow',
            activityId: f.activityId,
            scopeId: f.scopeId,
            ...(name ? { name } : {}),
            ...(guard ? { guard } : {}),
            ...(supplemental ? { decisionInput: true as const } : {})
        };
        const end = (key: string): DiagramEndpoint => {
            const [nodeId, portId] = key.split('|');

            return { kind: 'node', nodeId, ...(portId ? { portId } : {}) };
        };
        const moved = source !== this.binding('source') || target !== this.binding('target');

        return this.commit((e) => e.updateFlow(id, data, moved ? { source: end(source), target: end(target) } : undefined));
    };
}
