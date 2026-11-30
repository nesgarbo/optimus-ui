import { computed, Directive, inject, InjectionToken, input, signal, forwardRef } from '@angular/core';
import type { DiagramBpmnCategoryCatalog, DiagramBpmnDataCatalog, DiagramBpmnEventDefinition, DiagramBpmnFlow, DiagramBpmnIOItem, DiagramBpmnLoop, DiagramBpmnNode, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { BPMN_BOUNDARY_TRIGGERS, BPMN_EVENT_TRIGGERS, BPMN_GATEWAYS, BPMN_POSITIONS, BPMN_SIDES, BPMN_SUBPROCESSES, BPMN_TASKS, bpmnEnvelopeOf, bpmnPageProfile, diagramBpmnCategoryValue, readBpmnNode } from '../core/bpmn-model';
import { DiagramBpmnEditor } from '../core/bpmn-editor';
import { createDiagramId } from '../core/ids';
import type { DiagramNotationOutcome } from '../core/notation-support';
import { DiagramContextPart } from './ui-base';
import { DiagramBpmnRoot } from './ui-bpmn-root';

type Rec = Record<string, unknown>;
type Option = { label: string; value: string };
type Side = 'top' | 'right' | 'bottom' | 'left';
type Trigger = Extract<DiagramBpmnNode, { kind: 'boundary' }>['trigger'];

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const title = (s: string): string => s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const options = (list: readonly string[]): Option[] => list.map((value) => ({ label: title(value), value }));
const COMPOSITE = ['multiple', 'parallelMultiple'];
const KINDS = ['event', 'task', 'call', 'gateway', 'annotation', 'subprocess', 'dataReference', 'dataInput', 'dataOutput'] as const;
const LOOP_MODES = ['none', 'standard', 'sequential', 'parallel'] as const;
const DEFINITION_KINDS = ['message', 'signal', 'timer', 'conditional', 'error', 'escalation'] as const;

/** The scope of the inspector sections: the host provides itself under this token, so independently placed sections edit one selection. */
export const DIAGRAM_BPMN_INSPECTOR = new InjectionToken<DiagramBpmnInspectorModel>('DIAGRAM_BPMN_INSPECTOR');

/**
 * What the BPMN inspector sections edit: the selected node or flow, the page catalogs and the local IO. Every edit becomes one typed call
 * of the semantic root, so permissions, history and approval apply and a rejection keeps the saved value; a setter answers nothing, and the
 * controls show the saved value again after a refusal (`rollback`).
 */
@Directive({ standalone: true })
export abstract class DiagramBpmnInspectorModel extends DiagramContextPart {
    /**
     * The ID of the selected record; omitted, the first selected record.
     * @group Props
     */
    readonly entityId = input<string | undefined>(undefined);

    protected readonly root = inject(DiagramBpmnRoot, { optional: true });

    /** Changes when an edit was refused, so the controls show the saved values again. */
    readonly rollback = signal(0);

    readonly readOnly = computed(() => this.diagram.readOnly());
    /** Page catalogs stay editable without a selection; only read-only and a pending edit disable them. */
    readonly pageDisabled = computed(() => this.readOnly() || !this.root || this.root.busy());
    readonly disabled = computed(() => this.pageDisabled() || !this.record());
    readonly feedback = computed(() => this.root?.status() ?? '');
    readonly warnings = computed(() => this.root?.review().warnings ?? []);

    /** Unsaved text of the fields, by key. */
    readonly drafts = signal<Readonly<Record<string, string | number | boolean>>>({});

    draftValue<T extends string | number | boolean>(key: string, fallback: T): T {
        const v = this.drafts()[key];

        return (v === undefined ? fallback : v) as T;
    }

    setDraft(key: string, value: string | number | boolean): void {
        this.drafts.update((d) => ({ ...d, [key]: value }));
    }

    // ---- choices ------------------------------------------------------------------------------------------------------

    readonly newDefKind = signal<'object' | 'store'>('object');
    readonly newIoDirection = signal<'inputs' | 'outputs'>('inputs');
    readonly sideChoice = signal<Side>('bottom');
    readonly newDefinitionKind = signal<'message' | 'signal' | 'error' | 'escalation' | 'timer' | 'conditional'>('message');
    readonly definitionKindChoices: Option[] = options(DEFINITION_KINDS);
    readonly ioDirectionChoices: Option[] = [
        { label: 'Input', value: 'inputs' },
        { label: 'Output', value: 'outputs' }
    ];
    readonly dataKindChoices: Option[] = [
        { label: 'Data object', value: 'object' },
        { label: 'Data store', value: 'store' }
    ];
    readonly orderingChoices: Option[] = [
        { label: 'Parallel', value: 'parallel' },
        { label: 'Sequential', value: 'sequential' }
    ];
    readonly gatewayModeChoices: Option[] = [
        { label: 'Exclusive', value: 'exclusive' },
        { label: 'Parallel', value: 'parallel' }
    ];
    readonly envelopeChoices: Option[] = [
        { label: 'Plain', value: '' },
        { label: 'Initiating', value: 'initiating' },
        { label: 'Non-initiating', value: 'non_initiating' }
    ];

    options(list: readonly string[]): Option[] {
        return options(list);
    }

    // ---- the selection ------------------------------------------------------------------------------------------------

    private readonly selectedId = computed(() => this.entityId() ?? this.diagram.interaction().selectedIds[0]);

    protected readonly record = computed(() => {
        const id = this.selectedId();

        if (!id) return undefined;

        this.diagram.model();

        return this.diagram.store().getRecord('nodes', id) ?? this.diagram.store().getRecord('connectors', id);
    });

    private readonly pageId = computed(() => this.diagram.session().pageId);

    readonly entity = <T = unknown>(): T => this.record() as T;

    readonly node = computed<DiagramReadonly<DiagramBpmnNode> | null>(() => {
        const r = this.record();

        return r && 'bounds' in r ? (readBpmnNode(r) ?? null) : null;
    });

    readonly flow = computed(() => {
        const r = this.record();
        const d = r && 'source' in r ? (bpmnEnvelopeOf(r)?.data as unknown as DiagramReadonly<DiagramBpmnFlow> | undefined) : undefined;

        return d ?? null;
    });

    /** The saved nodes of the page, for choices. */
    private readonly nodes = computed(() => {
        const model = this.diagram.model();

        return model.nodes
            .filter((n) => n.pageId === this.pageId())
            .flatMap((n) => {
                const d = readBpmnNode(n);

                return d ? [{ rec: n, d }] : [];
            });
    });

    private readonly scopeKind = computed<'top' | 'ordinary' | 'event' | 'transaction' | 'adHoc'>(() => {
        const n = this.node();
        const scope = n ? this.nodes().find((x) => x.rec.id === n.scopeId) : undefined;

        return scope?.d.kind === 'subprocess' ? scope.d.subprocess : 'top';
    });

    readonly interrupting = (): boolean => {
        const n = this.node();

        return !!n && (n.kind === 'event' || n.kind === 'boundary') && n.interrupting !== false;
    };
    readonly collapsed = (): boolean => {
        const n = this.node();

        return n?.kind === 'subprocess' && n.collapsed;
    };
    readonly compensationEnabled = (): boolean => {
        const n = this.node();

        return !!n && (n.kind === 'task' || n.kind === 'call' || (n.kind === 'subprocess' && n.subprocess !== 'event'));
    };
    readonly cancelRemainingEnabled = (): boolean => {
        const n = this.node();

        return n?.kind === 'subprocess' && n.subprocess === 'adHoc' && n.adHoc?.ordering !== 'sequential';
    };
    readonly instantiateEnabled = (): boolean => {
        const n = this.node();

        return n?.kind === 'gateway' && n.gateway === 'eventBased' && this.scopeKind() === 'top';
    };

    // ---- catalogs -----------------------------------------------------------------------------------------------------

    private readonly profile = computed(() => bpmnPageProfile(this.diagram.model(), this.pageId()));
    readonly catalog = computed(() => this.profile()?.dataCatalog ?? ({ version: 1 as const, items: [], definitions: [] } as DiagramReadonly<DiagramBpmnDataCatalog>));
    readonly categories = computed(() => this.profile()?.categoryCatalog ?? ({ version: 1 as const, categories: [] } as DiagramReadonly<DiagramBpmnCategoryCatalog>));

    readonly categoryId = signal<string | null>(null);
    readonly categoryValueId = signal<string | null>(null);
    readonly dataDefinitionId = signal<string | null>(null);
    readonly itemId = signal<string | null>(null);
    readonly ioId = signal<string | null>(null);
    readonly eventDefinitionId = signal<string | null>(null);

    readonly categoryChoices = computed<Option[]>(() => this.categories().categories.map((c) => ({ label: c.name ?? c.id, value: c.id })));
    readonly activeCategory = computed(() => this.categories().categories.find((c) => c.id === this.categoryId()) ?? this.categories().categories[0]);
    readonly activeCategoryId = computed(() => this.activeCategory()?.id ?? '');
    readonly categoryValueChoices = computed<Option[]>(() => (this.activeCategory()?.values ?? []).map((v) => ({ label: v.value ?? v.id, value: v.id })));
    readonly activeCategoryValue = computed(() => this.activeCategory()?.values.find((v) => v.id === this.categoryValueId()) ?? this.activeCategory()?.values[0]);
    readonly activeCategoryValueId = computed(() => this.activeCategoryValue()?.id ?? '');
    readonly dataDefinitionChoices = computed<Option[]>(() => this.catalog().definitions.map((d) => ({ label: d.name ?? d.id, value: d.id })));
    readonly activeDataDefinition = computed(() => this.catalog().definitions.find((d) => d.id === this.dataDefinitionId()) ?? this.catalog().definitions[0]);
    readonly activeDataDefinitionId = computed(() => this.activeDataDefinition()?.id ?? '');
    readonly itemChoices = computed<Option[]>(() => this.catalog().items.map((i) => ({ label: i.name ?? i.id, value: i.id })));
    readonly activeItem = computed(() => this.catalog().items.find((i) => i.id === this.itemId()) ?? this.catalog().items[0]);
    readonly activeItemId = computed(() => this.activeItem()?.id ?? '');

    private readonly ioItems = computed(() => {
        const n = this.node();

        return [...(n?.io?.inputs ?? []).map((item) => ({ direction: 'inputs' as const, item })), ...(n?.io?.outputs ?? []).map((item) => ({ direction: 'outputs' as const, item }))];
    });
    readonly ioChoices = computed<Option[]>(() => this.ioItems().map((i) => ({ label: `${i.item.name ?? i.item.id} (${i.direction === 'inputs' ? 'input' : 'output'})`, value: i.item.id })));
    readonly activeIO = computed(() => this.ioItems().find((i) => i.item.id === this.ioId()) ?? this.ioItems()[0]);
    readonly activeIOId = computed(() => this.activeIO()?.item.id ?? '');

    private readonly definitions = computed(() => {
        const n = this.node();

        return n && (n.kind === 'event' || n.kind === 'boundary') ? (n.definitions ?? []) : [];
    });
    readonly eventDefinitionChoices = computed<Option[]>(() => this.definitions().map((d) => ({ label: this.definitionText(d), value: d.id })));
    readonly activeEventDefinition = computed(() => this.definitions().find((d) => d.id === this.eventDefinitionId()) ?? this.definitions()[0]);
    readonly activeEventDefinitionId = computed(() => this.activeEventDefinition()?.id ?? '');

    readonly groupMembers = computed(() => {
        const n = this.node();

        return n?.kind === 'group' ? (diagramBpmnCategoryValue(this.diagram.model(), this.pageId(), n.categoryValueId)?.value.memberIds ?? []) : [];
    });

    /** The process pages a call activity can name. */
    readonly callablePages = computed(() => this.diagram.model().pages.filter((p) => bpmnPageProfile(this.diagram.model(), p.id)?.kind === 'process'));
    readonly callableChoices = computed<Option[]>(() => this.callablePages().map((p) => ({ label: p.name, value: p.id })));

    /** The sequence flows that leave the selected node, for the default flow. */
    readonly outgoingChoices = computed<Option[]>(() => {
        const id = this.selectedId();

        return this.diagram
            .model()
            .connectors.filter((c) => c.source.kind === 'node' && c.source.nodeId === id && bpmnEnvelopeOf(c)?.data['kind'] === 'sequence')
            .map((c) => ({ label: c.id, value: c.id }));
    });
    /** The other nodes of the page that can be the target of a Link throw or a compensation: Link catches and ordinary activities. */
    readonly linkCatchChoices = computed<Option[]>(() =>
        this.nodes()
            .filter((n) => n.d.kind === 'event' && n.d.trigger === 'link' && n.d.position === 'intermediateCatch')
            .map((n) => ({ label: n.rec.labels[0]?.text || n.rec.id, value: n.rec.id }))
    );
    readonly activityChoices = computed<Option[]>(() =>
        this.nodes()
            .filter((n) => (n.d.kind === 'task' || n.d.kind === 'call' || (n.d.kind === 'subprocess' && n.d.subprocess !== 'event')) && !('isForCompensation' in n.d && n.d.isForCompensation))
            .map((n) => ({ label: n.rec.labels[0]?.text || n.rec.id, value: n.rec.id }))
    );
    readonly handlerChoices = computed<Option[]>(() =>
        this.nodes()
            .filter((n) => 'isForCompensation' in n.d && n.d.isForCompensation)
            .map((n) => ({ label: n.rec.labels[0]?.text || n.rec.id, value: n.rec.id }))
    );
    /** The local IO IDs of the owner of the selected data association. */
    readonly associationIOChoices = computed<Option[]>(() => {
        const f = this.flow();
        const r = this.record();

        if (!f || f.kind !== 'dataAssociation' || !r || !('source' in r)) return [];

        const ownerId = [r.source, r.target].map((e) => (e.kind === 'node' ? e.nodeId : '')).find((id) => this.nodes().some((n) => n.rec.id === id && n.d.kind !== 'dataReference' && n.d.kind !== 'dataInput' && n.d.kind !== 'dataOutput'));
        const io = this.nodes().find((n) => n.rec.id === ownerId)?.d.io;

        return (f.direction === 'input' ? (io?.inputs ?? []) : (io?.outputs ?? [])).map((i) => ({ label: i.name ?? i.id, value: i.id }));
    });

    chooseCategory(id: string | null): void {
        this.categoryId.set(id);
        this.categoryValueId.set(null);
    }

    // ---- kinds --------------------------------------------------------------------------------------------------------

    readonly kinds = KINDS;
    readonly positions = BPMN_POSITIONS;
    readonly tasks = BPMN_TASKS;
    readonly gateways = BPMN_GATEWAYS;
    readonly subprocesses = BPMN_SUBPROCESSES;
    readonly boundaryTriggers = BPMN_BOUNDARY_TRIGGERS;
    readonly sides = BPMN_SIDES;
    readonly directions = ['none', 'one', 'both'] as const;
    readonly loopModes = LOOP_MODES;
    readonly definitionKinds = DEFINITION_KINDS;

    triggers = (position: keyof typeof BPMN_EVENT_TRIGGERS) => BPMN_EVENT_TRIGGERS[position];

    // ---- edits --------------------------------------------------------------------------------------------------------

    /** Runs an editor call; true when it was saved. A refused or pending edit asks the controls to show the saved values. */
    protected commit(action: (editor: DiagramBpmnEditor) => DiagramNotationOutcome | void, disabled = this.disabled()): boolean {
        const root = this.root;

        if (!root || disabled) return false;

        const before = this.diagram.store().revision;

        root.run(action);

        const saved = this.diagram.store().revision !== before;

        if (!saved) this.rollback.update((n) => n + 1);

        return saved;
    }

    private editNode(mutate: (d: Rec) => void): boolean {
        const node = this.node();
        const id = this.selectedId();

        if (!node || !id) return false;

        const next = clone(node) as unknown as Rec;

        mutate(next);

        return this.commit((e) => e.updateNode(id, next as unknown as DiagramBpmnNode));
    }

    private editFlow(mutate: (d: Rec) => void): boolean {
        const flow = this.flow();
        const id = this.selectedId();

        if (!flow || !id) return false;

        const next = clone(flow) as unknown as Rec;

        mutate(next);

        return this.commit((e) => e.updateFlow(id, next as unknown as DiagramBpmnFlow));
    }

    private set(d: Rec, key: string, value: unknown): void {
        if (value === undefined || value === '' || value === null) delete d[key];
        else d[key] = value;
    }

    private text(value: string): string | undefined {
        return value.trim() ? value.trim() : undefined;
    }

    // Kinds, events

    kindChange = (kind: DiagramBpmnNode['kind']): void => {
        const n = this.node();

        if (!n || n.kind === kind) return;

        const scope = { processId: n.processId, scopeId: n.scopeId };
        const profile: Record<string, Rec> = {
            event: { kind: 'event', position: 'intermediateCatch', trigger: 'message' },
            task: { kind: 'task', task: 'none' },
            call: { kind: 'call' },
            gateway: { kind: 'gateway', gateway: 'exclusive' },
            annotation: { kind: 'annotation' },
            subprocess: { kind: 'subprocess', subprocess: 'ordinary', collapsed: false },
            dataReference: { kind: 'dataReference', dataKind: 'object' },
            dataInput: { kind: 'dataInput' },
            dataOutput: { kind: 'dataOutput' }
        };
        const id = this.selectedId()!;

        this.commit((e) => e.updateNode(id, { ...scope, ...profile[kind] } as unknown as DiagramBpmnNode));
    };

    private reconcileEvent(d: Rec, interruptingHint?: boolean): void {
        const trigger = d['trigger'] as string;
        const position = d['position'] as string | undefined;

        if (!COMPOSITE.includes(trigger)) delete d['definitions'];

        if (trigger !== 'link') delete d['link'];

        if (!(trigger === 'compensation' && (position === 'intermediateThrow' || position === 'end'))) delete d['compensation'];

        if (d['kind'] === 'boundary') {
            d['interrupting'] = trigger === 'error' || trigger === 'cancel' ? true : trigger === 'compensation' ? false : (interruptingHint ?? (d['interrupting'] as boolean | undefined) ?? true);

            return;
        }

        if (position === 'start' && this.scopeKind() === 'event') d['interrupting'] = trigger === 'error' ? true : trigger === 'compensation' ? false : (interruptingHint ?? (d['interrupting'] as boolean | undefined) ?? true);
        else delete d['interrupting'];
    }

    eventPosition = (position: Extract<DiagramBpmnNode, { kind: 'event' }>['position']): void => {
        this.editNode((d) => {
            const allowed = BPMN_EVENT_TRIGGERS[position] as readonly string[];

            d['position'] = position;

            if (!allowed.includes(d['trigger'] as string)) d['trigger'] = allowed[0];

            this.reconcileEvent(d);
        });
    };

    eventTrigger = (trigger: Extract<DiagramBpmnNode, { kind: 'event' }>['trigger']): void => {
        this.editNode((d) => {
            d['trigger'] = trigger;
            this.reconcileEvent(d);
        });
    };

    boundaryTrigger = (trigger: Trigger): void => {
        this.editNode((d) => {
            d['trigger'] = trigger;
            this.reconcileEvent(d);
        });
    };

    toggleInterrupting = (): void => {
        this.editNode((d) => {
            d['interrupting'] = d['interrupting'] === false;
        });
    };

    placeBoundary = (side: Side): void => {
        const id = this.selectedId();
        const offset = this.record() && 'attachment' in (this.record() as Rec) ? ((this.record() as { attachment?: { offset: number } }).attachment?.offset ?? 0.75) : 0.75;

        if (id) this.commit((e) => e.placeAttachment(id, side, offset));
    };

    compensationActivity = (): void => {
        this.editNode((d) => {
            if (d['isForCompensation']) delete d['isForCompensation'];
            else d['isForCompensation'] = true;
        });
    };

    definitionText = (d: DiagramReadonly<DiagramBpmnEventDefinition>): string => {
        const value = 'reference' in d ? d.reference : 'expression' in d ? d.expression : undefined;

        return `${title(d.kind)}${value ? `: ${value}` : ''}`;
    };

    addDefinition = (kind: DiagramBpmnEventDefinition['kind']): void => {
        this.editNode((d) => {
            const list = (d['definitions'] as Rec[] | undefined) ?? [];
            const used = new Set(list.map((x) => x['id'] as string));

            d['definitions'] = [...list, { id: createDiagramId(kind, used), kind }];
        });
    };

    removeDefinition = (id: string): void => {
        this.editNode((d) => {
            const list = ((d['definitions'] as Rec[] | undefined) ?? []).filter((x) => x['id'] !== id);

            this.set(d, 'definitions', list.length ? list : undefined);
        });
    };

    clearDefinitions = (): void => {
        this.editNode((d) => void delete d['definitions']);
    };

    definitionDetail = (id: string, value: string): void => {
        this.editNode((d) => {
            for (const def of (d['definitions'] as Rec[] | undefined) ?? []) {
                if (def['id'] !== id) continue;

                const key = def['kind'] === 'timer' || def['kind'] === 'conditional' ? 'expression' : 'reference';

                this.set(def, key, this.text(value));
            }
        });
    };

    linkProperties = (name: string, targetId: string): void => {
        this.editNode((d) => {
            const link: Rec = { name: name.trim() };

            if (targetId) link['targetId'] = targetId;

            if (link['name']) d['link'] = link;
            else delete d['link'];
        });
    };

    clearLink = (): void => {
        this.editNode((d) => void delete d['link']);
    };

    compensationTarget = (activityId: string, waitForCompletion: boolean): void => {
        this.editNode((d) => {
            const target: Rec = {};

            if (activityId) target['activityId'] = activityId;

            if (!waitForCompletion) target['waitForCompletion'] = false;

            this.set(d, 'compensation', Object.keys(target).length ? target : undefined);
        });
    };

    associateHandler = (targetId: string): void => {
        const n = this.node();
        const id = this.selectedId();

        if (!n || !id || !targetId) return;

        const flowId = createDiagramId(`${id}-handler`, new Set(this.diagram.model().connectors.map((c) => c.id)));

        this.commit((e) => e.connect(flowId, id, targetId, { processId: n.processId, scopeId: n.scopeId, kind: 'association', direction: 'one' }));
    };

    // Activities

    taskChange = (task: Extract<DiagramBpmnNode, { kind: 'task' }>['task']): void => {
        this.editNode((d) => {
            if (d['task'] === task) return;

            d['task'] = task;
            delete d['script'];
            delete d['scriptFormat'];
            delete d['implementation'];
        });
    };

    subprocessChange = (subprocess: 'ordinary' | 'event' | 'transaction' | 'adHoc'): void => {
        this.editNode((d) => {
            if (d['subprocess'] === subprocess) return;

            d['subprocess'] = subprocess;

            if (subprocess !== 'adHoc') delete d['adHoc'];

            if (subprocess === 'event') {
                delete d['loop'];
                delete d['isForCompensation'];
            }
        });
    };

    collapse = (): void => {
        this.editNode((d) => void (d['collapsed'] = !d['collapsed']));
    };

    readonly selectedLoop = (): 'none' | 'standard' | 'sequential' | 'parallel' => {
        const n = this.node();
        const loop = n && 'loop' in n ? (n.loop as DiagramReadonly<DiagramBpmnLoop> | undefined) : undefined;

        return !loop ? 'none' : loop.kind === 'standard' ? 'standard' : loop.sequential ? 'sequential' : 'parallel';
    };

    loopMode = (mode: 'none' | 'standard' | 'sequential' | 'parallel'): void => {
        const loop: DiagramBpmnLoop | undefined = mode === 'none' ? undefined : mode === 'standard' ? { kind: 'standard' } : { kind: 'multiInstance', ...(mode === 'sequential' ? { sequential: true } : {}) };

        this.setLoop(loop as DiagramBpmnLoop);
    };

    setLoop = (loop: DiagramBpmnLoop): void => {
        this.editNode((d) => this.set(d, 'loop', loop));
    };

    standardLoop = (condition: string, maximum: string, testBefore: boolean): void => {
        const max = Number.parseInt(maximum, 10);

        this.setLoop({ kind: 'standard', ...(testBefore ? { testBefore: true } : {}), ...(this.text(condition) ? { condition: this.text(condition) } : {}), ...(Number.isFinite(max) && maximum.trim() ? { maximum: max } : {}) });
    };

    multiLoop = (cardinality: string, completionCondition: string): void => {
        const n = this.node();
        const sequential = !!n && 'loop' in n && n.loop?.kind === 'multiInstance' && n.loop.sequential === true;

        this.setLoop({
            kind: 'multiInstance',
            ...(sequential ? { sequential: true } : {}),
            ...(this.text(cardinality) ? { cardinality: this.text(cardinality) } : {}),
            ...(this.text(completionCondition) ? { completionCondition: this.text(completionCondition) } : {})
        });
    };

    callTarget = (processId: string): void => {
        this.editNode((d) => this.set(d, 'calledElement', processId ? { documentId: this.diagram.model().id, processId } : undefined));
    };

    scriptProperties = (script: string, scriptFormat: string): void => {
        this.editNode((d) => {
            this.set(d, 'script', this.text(script));
            this.set(d, 'scriptFormat', this.text(scriptFormat));
        });
    };

    ruleImplementation = (implementation: string): void => {
        this.editNode((d) => this.set(d, 'implementation', this.text(implementation)));
    };

    adHocOrdering = (ordering: 'parallel' | 'sequential'): void => {
        this.editNode((d) => {
            const ad = { ...((d['adHoc'] as Rec | undefined) ?? {}), ordering };

            if (ordering === 'sequential') delete ad['cancelRemainingInstances'];

            d['adHoc'] = ad;
        });
    };

    adHocCompletion = (completionCondition: string): void => {
        this.editNode((d) => {
            const ad = { ...((d['adHoc'] as Rec | undefined) ?? {}) };

            this.set(ad, 'completionCondition', this.text(completionCondition));
            this.set(d, 'adHoc', Object.keys(ad).length ? ad : undefined);
        });
    };

    adHocCancel = (): void => {
        this.editNode((d) => {
            const ad = { ...((d['adHoc'] as Rec | undefined) ?? {}) };

            ad['cancelRemainingInstances'] = ad['cancelRemainingInstances'] === false;
            d['adHoc'] = ad;
        });
    };

    // Gateways and flows

    gatewayChange = (gateway: Extract<DiagramBpmnNode, { kind: 'gateway' }>['gateway']): void => {
        this.editNode((d) => {
            if (d['gateway'] === gateway) return;

            d['gateway'] = gateway;
            delete d['activationCondition'];
            delete d['instantiate'];
            delete d['eventGatewayType'];
        });
    };

    gatewayInstantiate = (): void => {
        this.editNode((d) => {
            if (d['instantiate']) {
                delete d['instantiate'];
                delete d['eventGatewayType'];
            } else d['instantiate'] = true;
        });
    };

    eventGatewayMode = (eventGatewayType: 'exclusive' | 'parallel'): void => {
        this.editNode((d) => this.set(d, 'eventGatewayType', eventGatewayType === 'parallel' ? 'parallel' : undefined));
    };

    gatewayActivation = (value: string): void => {
        this.editNode((d) => this.set(d, 'activationCondition', this.text(value)));
    };

    setDefault = (id: string): void => {
        this.editNode((d) => this.set(d, 'defaultFlowId', id || undefined));
    };

    messageDisplay = (messageVisibleKind?: 'initiating' | 'non_initiating'): void => {
        this.editFlow((d) => this.set(d, 'messageVisibleKind', messageVisibleKind));
    };

    conditionChange = (value: string): void => {
        this.editFlow((d) => this.set(d, 'condition', this.text(value)));
    };

    directionChange = (direction: 'none' | 'one' | 'both'): void => {
        this.editFlow((d) => void (d['direction'] = direction));
    };

    associationIO = (ioId: string): void => {
        this.editFlow((d) => void (d['ioId'] = ioId));
    };

    // Data and IO

    dataKind = (dataKind: 'object' | 'store'): void => {
        this.editNode((d) => {
            if (d['dataKind'] === dataKind) return;

            d['dataKind'] = dataKind;
            delete d['definitionId'];
        });
    };

    reference = (definitionId: string, state: string): void => {
        this.editNode((d) => {
            this.set(d, 'definitionId', definitionId || undefined);
            this.set(d, 'state', this.text(state));
        });
    };

    duplicateReference = (): void => {
        const id = this.selectedId();
        const rec = id ? this.diagram.store().getRecord('nodes', id) : undefined;

        if (!id || !rec) return;

        const used = new Set(this.diagram.model().nodes.map((n) => n.id));
        const next = createDiagramId(id, used);

        this.commit((e) =>
            e.duplicateDataReference(id, {
                id: next,
                pageId: rec.pageId,
                layerId: rec.layerId,
                ...(rec.parentId ? { parentId: rec.parentId } : {}),
                bounds: { x: rec.bounds.x + 40, y: rec.bounds.y + 40, width: rec.bounds.width, height: rec.bounds.height }
            })
        );
    };

    processIO = (name: string, item: string, state: string, collection: boolean): void => {
        this.editNode((d) => {
            this.set(d, 'name', this.text(name));
            this.set(d, 'itemDefinitionId', item || undefined);
            this.set(d, 'state', this.text(state));

            if (item) delete d['isCollection'];
            else this.set(d, 'isCollection', collection ? true : undefined);
        });
    };

    private ioItem(id: string, name: string, item: string, state: string, collection: boolean): DiagramBpmnIOItem {
        return { id, ...(this.text(name) ? { name: this.text(name) } : {}), ...(item ? { itemDefinitionId: item } : collection ? { isCollection: true } : {}), ...(this.text(state) ? { state: this.text(state) } : {}) };
    }

    saveIO = (direction: 'inputs' | 'outputs', id: string, name: string, item: string, state: string, collection: boolean): void => {
        const target = this.selectedId();
        const node = this.node();

        if (!target || !node || !id.trim()) return;

        const io = clone(node.io ?? { inputs: [], outputs: [] }) as { inputs: DiagramBpmnIOItem[]; outputs: DiagramBpmnIOItem[] };
        const entry = this.ioItem(id.trim(), name, item, state, collection);
        const other = direction === 'inputs' ? 'outputs' : 'inputs';
        const replace = (list: DiagramBpmnIOItem[]) => (list.some((x) => x.id === entry.id) ? list.map((x) => (x.id === entry.id ? entry : x)) : [...list, entry]);

        io[other] = io[other].filter((x) => x.id !== entry.id);
        io[direction] = replace(io[direction]);
        this.commit((e) => e.setIO(target, io));
    };

    removeIO = (direction: 'inputs' | 'outputs', id: string): void => {
        const target = this.selectedId();
        const node = this.node();

        if (!target || !node?.io) return;

        const io = clone(node.io) as { inputs: DiagramBpmnIOItem[]; outputs: DiagramBpmnIOItem[] };

        io[direction] = io[direction].filter((x) => x.id !== id);
        this.commit((e) => e.setIO(target, io.inputs.length || io.outputs.length ? io : undefined));
    };

    clearIO = (): void => {
        const target = this.selectedId();

        if (target) this.commit((e) => e.setIO(target));
    };

    renameIO = (oldId: string, newId: string): void => {
        const target = this.selectedId();

        if (target && newId.trim()) this.commit((e) => e.renameIO(target, oldId, newId.trim()));
    };

    // Page catalogs

    saveCatalog = (catalog: DiagramBpmnDataCatalog): void => {
        this.commit((e) => e.setDataCatalog(this.pageId(), catalog), this.pageDisabled());
    };

    private catalogDraft(): { version: 1; items: Rec[]; definitions: Rec[] } {
        return clone(this.catalog()) as unknown as { version: 1; items: Rec[]; definitions: Rec[] };
    }

    addItem = (id: string, structure: string, isCollection: boolean): void => {
        const c = this.catalogDraft();
        const used = new Set([...c.items, ...c.definitions].map((x) => x['id'] as string));
        const item: Rec = { id: id.trim() || createDiagramId('item', used), ...(this.text(structure) ? { structure: this.text(structure) } : {}), ...(isCollection ? { isCollection: true } : {}) };

        c.items.push(item);
        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    removeItem = (id: string): void => {
        const c = this.catalogDraft();

        c.items = c.items.filter((x) => x['id'] !== id);
        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    toggleItemCollection = (id: string): void => {
        const c = this.catalogDraft();

        for (const item of c.items) if (item['id'] === id) this.set(item, 'isCollection', item['isCollection'] ? undefined : true);

        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    addDataDefinition = (kind: 'object' | 'store', id: string, name: string, itemDefinitionId: string, isCollection: boolean): void => {
        const c = this.catalogDraft();
        const used = new Set([...c.items, ...c.definitions].map((x) => x['id'] as string));
        const n = this.node();
        const scope = n && n.kind !== 'group' ? { processId: n.processId, scopeId: n.scopeId } : { processId: this.pageId(), scopeId: this.pageId() };
        const def: Rec = { id: id.trim() || createDiagramId(kind, used), kind, ...(this.text(name) ? { name: this.text(name) } : {}), ...(itemDefinitionId ? { itemDefinitionId } : {}) };

        if (kind === 'object') {
            Object.assign(def, scope);

            if (!itemDefinitionId && isCollection) def['isCollection'] = true;
        }

        c.definitions.push(def);
        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    removeDataDefinition = (id: string): void => {
        const c = this.catalogDraft();

        c.definitions = c.definitions.filter((x) => x['id'] !== id);
        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    definitionName = (id: string, name: string): void => {
        const c = this.catalogDraft();

        for (const def of c.definitions) if (def['id'] === id) this.set(def, 'name', this.text(name));

        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    storeCapacity = (id: string, value: string, isUnlimited: boolean): void => {
        const c = this.catalogDraft();
        const n = Number.parseInt(value, 10);

        for (const def of c.definitions) {
            if (def['id'] !== id || def['kind'] !== 'store') continue;

            this.set(def, 'capacity', Number.isFinite(n) && value.trim() ? n : undefined);
            this.set(def, 'isUnlimited', isUnlimited ? true : undefined);
        }

        this.saveCatalog(c as unknown as DiagramBpmnDataCatalog);
    };

    // Categories and groups

    private saveCategories(mutate: (c: { version: 1; categories: { id: string; name?: string; values: { id: string; value?: string; memberIds: string[] }[] }[] }) => void): void {
        const c = clone(this.categories()) as unknown as { version: 1; categories: { id: string; name?: string; values: { id: string; value?: string; memberIds: string[] }[] }[] };

        mutate(c);
        this.commit((e) => e.setCategoryCatalog(this.pageId(), c as unknown as DiagramBpmnCategoryCatalog), this.pageDisabled());
    }

    private usedIds(): Set<string> {
        const used = new Set<string>([...this.diagram.model().nodes.map((n) => n.id), ...this.diagram.model().connectors.map((n) => n.id)]);

        for (const c of this.categories().categories) {
            used.add(c.id);
            c.values.forEach((v) => used.add(v.id));
        }

        return used;
    }

    addCategory = (id: string): void => {
        const next = id.trim() || createDiagramId('category', this.usedIds());

        this.saveCategories((c) => void c.categories.push({ id: next, name: next, values: [] }));
        this.categoryId.set(next);
    };

    renameCategory = (id: string, name: string): void => {
        this.saveCategories((c) => {
            for (const cat of c.categories) if (cat.id === id) this.set(cat, 'name', this.text(name));
        });
    };

    removeCategory = (id: string): void => {
        this.saveCategories((c) => void (c.categories = c.categories.filter((x) => x.id !== id)));
        this.categoryId.set(null);
    };

    addCategoryValue = (categoryId: string, id: string): void => {
        const next = id.trim() || createDiagramId('value', this.usedIds());

        this.saveCategories((c) => void c.categories.find((x) => x.id === categoryId)?.values.push({ id: next, value: next, memberIds: [] }));
        this.categoryValueId.set(next);
    };

    removeCategoryValue = (categoryId: string, id: string): void => {
        this.saveCategories((c) => {
            const cat = c.categories.find((x) => x.id === categoryId);

            if (cat) cat.values = cat.values.filter((v) => v.id !== id);
        });
        this.categoryValueId.set(null);
    };

    saveCategoryValue = (categoryId: string, id: string, value: string, members: string): void => {
        const list = [...new Set(members.split(/[\s,]+/).filter(Boolean))];

        this.saveCategories((c) => {
            const v = c.categories.find((x) => x.id === categoryId)?.values.find((x) => x.id === id);

            if (!v) return;

            this.set(v, 'value', this.text(value));
            v.memberIds = list;
        });
    };

    bindGroup = (id: string): void => {
        this.editNode((d) => this.set(d, 'categoryValueId', id || undefined));
    };

    captureGroup = (): void => {
        const id = this.selectedId();

        if (id) this.commit((e) => e.categorizeEnclosed(id));
    };

    selectGroupMembers = (): void => {
        const members = this.groupMembers();

        if (members.length) this.diagram.session().select(members);
    };

    duplicateGroup = (): void => {
        const id = this.selectedId();
        const rec = id ? this.diagram.store().getRecord('nodes', id) : undefined;

        if (!id || !rec) return;

        const next = createDiagramId(id, new Set(this.diagram.model().nodes.map((n) => n.id)));

        this.commit((e) => e.duplicateGroup(id, { id: next, pageId: rec.pageId, layerId: rec.layerId, bounds: { x: rec.bounds.x + 40, y: rec.bounds.y + 40, width: rec.bounds.width, height: rec.bounds.height } }));
    };

    /** The canonical select value of a kind: used by the classification controls. */
    canonicalSelect = (value: string | undefined): string => value ?? '';
}

/** The inspector as a directive: place it inside `p-diagram-bpmn-root` and call its actions from your own controls. */
@Directive({
    selector: '[pDiagramBpmnInspector]',
    exportAs: 'pDiagramBpmnInspector',
    standalone: true,
    providers: [{ provide: DIAGRAM_BPMN_INSPECTOR, useExisting: forwardRef(() => DiagramBpmnInspector) }]
})
export class DiagramBpmnInspector extends DiagramBpmnInspectorModel {}

/** A shared inspector scope for independently composed notation controls. */
@Directive({
    selector: '[pDiagramBpmnInspectorHost]',
    exportAs: 'pDiagramBpmnInspectorHost',
    standalone: true,
    providers: [{ provide: DIAGRAM_BPMN_INSPECTOR, useExisting: forwardRef(() => DiagramBpmnInspectorHost) }]
})
export class DiagramBpmnInspectorHost extends DiagramBpmnInspectorModel {}
