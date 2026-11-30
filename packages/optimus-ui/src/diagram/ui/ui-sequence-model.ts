import { computed, Directive, effect, inject, input, signal, untracked, type InputSignal, type Signal, type WritableSignal } from '@angular/core';
import type { DiagramReadonly, DiagramRecord, DiagramSequenceData, DiagramSequenceMessageSort, DiagramSequenceOperator } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from '../context';
import { DIAGRAM_SEQUENCE_MESSAGE_SORTS, DIAGRAM_SEQUENCE_OPERATORS, readDiagramSequence } from '../core/sequence-model';
import { sequenceParticipantText, sequenceStructure } from '../core/sequence-structure';
import { DiagramSequenceRoot } from './ui-sequence-root';

type Choice = { label: string; value: string };

const LABELS: Record<string, string> = {
    synchCall: 'Synchronous call',
    asynchCall: 'Asynchronous call',
    asynchSignal: 'Asynchronous signal',
    reply: 'Reply',
    create: 'Create',
    delete: 'Delete',
    object: 'Object',
    actor: 'Actor',
    alt: 'alt (alternatives)',
    opt: 'opt (optional)',
    loop: 'loop',
    par: 'par (parallel)',
    seq: 'seq (weak sequence)',
    strict: 'strict (strict sequence)',
    break: 'break',
    critical: 'critical',
    neg: 'neg (invalid)',
    assert: 'assert'
};

const KINDS: Record<string, string> = {
    interaction: 'Interaction',
    participant: 'Participant',
    lifeline: 'Lifeline',
    message: 'Message',
    occurrence: 'Message occurrence',
    executionOccurrence: 'Execution boundary',
    execution: 'Execution',
    fragment: 'Fragment',
    operand: 'Operand'
};

/**
 * What the Sequence form controls edit: the selected record of the explicit `entityId`, the choices that follow from its Interaction, drafts
 * apart from the saved data, and one action per semantic edit. Every action runs through the editor of the nearest `p-diagram-sequence-root`,
 * so permissions, approval and history apply, and the saved model only changes when the edit commits.
 */
@Directive({ standalone: true })
export abstract class DiagramSequenceInspectorModel {
    private readonly diagram = inject(DIAGRAM_CONTEXT);
    private readonly root = inject(DiagramSequenceRoot);

    /**
     * The ID of the record to edit. Bind it to the first selected ID.
     * @group Props
     */
    readonly entityId: InputSignal<string | null> = input<string | null>(null);

    readonly readOnly: Signal<boolean> = this.diagram.readOnly;
    readonly disabled: Signal<boolean> = computed(() => this.diagram.readOnly() || this.root.busy());
    readonly feedback: Signal<string> = computed(() => this.root.status());
    readonly warnings = computed(() => this.root.warnings());
    readonly warningCount: Signal<number> = computed(() => this.warnings().length);

    /** Unsaved field values by key; they follow the saved record whenever the selection or the model changes. */
    readonly drafts: WritableSignal<Readonly<Record<string, string | boolean>>> = signal({});
    readonly operandId: WritableSignal<string | null> = signal(null);

    readonly sorts = DIAGRAM_SEQUENCE_MESSAGE_SORTS;
    readonly operators = DIAGRAM_SEQUENCE_OPERATORS;
    readonly sortChoices: { label: string; value: DiagramSequenceMessageSort }[] = DIAGRAM_SEQUENCE_MESSAGE_SORTS.map((value) => ({ label: LABELS[value]!, value }));
    readonly operatorChoices: { label: string; value: DiagramSequenceOperator }[] = DIAGRAM_SEQUENCE_OPERATORS.map((value) => ({ label: LABELS[value]!, value }));
    readonly profileChoices: Choice[] = [
        { label: 'Object', value: 'object' },
        { label: 'Actor', value: 'actor' }
    ];

    /** The selected record, or `undefined` when nothing usable is selected. */
    readonly entity = computed<DiagramReadonly<DiagramRecord> | undefined>(() => {
        this.diagram.model();

        const id = this.entityId();

        return id ? (this.diagram.store().getRecord('nodes', id) ?? this.diagram.store().getRecord('connectors', id)) : undefined;
    });

    readonly data: Signal<DiagramReadonly<DiagramSequenceData> | undefined> = computed(() => readDiagramSequence(this.entity()));

    private readonly structure = computed(() => sequenceStructure(this.diagram.model()));

    /** The operand a fragment form edits: the chosen one, else the first. */
    readonly activeOperand: Signal<string> = computed(() => {
        const data = this.data();
        const operands = data?.kind === 'fragment' ? data.operands : [];
        const chosen = this.operandId();

        return chosen && operands.includes(chosen) ? chosen : (operands[0] ?? '');
    });

    constructor() {
        // A draft belongs to the saved state it was typed against.
        effect(() => {
            this.entityId();
            this.diagram.model();
            untracked(() => this.drafts.set({}));
        });
    }

    optionLabel = (value: string): string => LABELS[value] ?? value;

    semanticLabel = (kind?: string): string => KINDS[kind ?? this.data()?.kind ?? ''] ?? 'Element';

    draftValue<T extends string | boolean>(key: string, saved: T): T {
        const draft = this.drafts()[key];

        return (draft === undefined ? saved : draft) as T;
    }

    setDraft(key: string, value: string | boolean): void {
        this.drafts.update((drafts) => ({ ...drafts, [key]: value }));
    }

    /** The scopes of the Interaction of the selection: the frame itself, then every operand. */
    scopes = (): { id: string; label: string }[] => {
        const data = this.data();
        const interactionId = data && data.kind !== 'page' ? (data.kind === 'interaction' ? this.entityId() : (data as { interactionId: string }).interactionId) : undefined;
        const s = this.structure();

        if (!interactionId) return [];

        return [
            { id: interactionId, label: `${s.interactions.get(interactionId)?.data.name || 'Interaction'} (frame)` },
            ...[...s.operands.values()].filter((o) => o.data.interactionId === interactionId).map((o) => ({ id: o.id, label: `${s.fragments.get(o.data.fragmentId)?.data.name || o.data.fragmentId} · [${o.data.guard || 'unguarded'}]` }))
        ];
    };

    record = (): DiagramReadonly<DiagramRecord> | undefined => this.entity();

    lifelines = (): { id: string; label: string }[] => {
        const interactionId = this.scopes()[0]?.id;
        const s = this.structure();

        return [...s.lifelines.values()].filter((l) => l.data.interactionId === interactionId).map((l) => ({ id: l.id, label: sequenceParticipantText(s.participants.get(l.data.participantId)?.data ?? { name: l.id, typeName: '' }) || l.id }));
    };

    occurrences = (): { id: string; label: string; lifelineId: string; position: number }[] => {
        const interactionId = this.scopes()[0]?.id;
        const s = this.structure();
        const own = [...s.occurrences.values()]
            .filter((o) => o.data.interactionId === interactionId)
            .map((o) => ({ id: o.id, lifelineId: o.data.lifelineId, position: o.data.position, label: `${o.data.role} ${s.messages.get(o.data.messageId)?.data.name || o.data.messageId} @ ${o.data.position}` }));
        const bounds = [...s.executionOccurrences.values()].filter((o) => o.data.interactionId === interactionId).map((o) => ({ id: o.id, lifelineId: o.data.lifelineId, position: o.data.position, label: `${o.id} @ ${o.data.position}` }));

        return [...own, ...bounds].sort((a, b) => a.position - b.position);
    };

    readonly scopeChoices: Signal<Choice[]> = computed(() => this.scopes().map((s) => ({ label: s.label, value: s.id })));

    readonly defaultScope: Signal<string> = computed(() => {
        const data = this.data();

        return data && 'scopeId' in data ? data.scopeId : (this.scopes()[0]?.id ?? '');
    });

    readonly lifelineChoices: Signal<Choice[]> = computed(() => this.lifelines().map((l) => ({ label: l.label, value: l.id })));

    readonly occurrenceChoices: Signal<Choice[]> = computed(() => {
        const data = this.data();
        const lifeline = data?.kind === 'execution' ? data.lifelineId : undefined;

        return this.occurrences()
            .filter((o) => !lifeline || o.lifelineId === lifeline)
            .map((o) => ({ label: o.label, value: o.id }));
    });

    readonly operandChoices: Signal<Choice[]> = computed(() => {
        const data = this.data();
        const s = this.structure();

        return data?.kind === 'fragment' ? data.operands.map((id) => ({ label: `[${s.operands.get(id)?.data.guard || 'unguarded'}]`, value: id })) : [];
    });

    /** The synchronous calls a reply can bind to, after the choice of no call. */
    readonly callChoices: Signal<Choice[]> = computed(() => [
        { label: 'No call', value: '' },
        ...[...this.structure().messages.values()].filter((m) => m.data.sort === 'synchCall' && m.id !== this.entityId()).map((m) => ({ label: `${m.data.name || m.id}`, value: m.id }))
    ]);

    bounds = () => this.diagram.store().getRecord('nodes', this.entityId() ?? '')?.bounds;

    /** The left edge of the column of the selected participant. */
    column = (): number => {
        const b = this.bounds();

        return b ? b.x + b.width / 2 - 90 : 0;
    };

    /** The occurrence at one end of the selected message. */
    end = (role: 'send' | 'receive') => {
        const data = this.data();
        const s = this.structure();

        return data?.kind === 'message' ? s.occurrences.get(role === 'send' ? data.sendId : data.receiveId)?.data : undefined;
    };

    // ---- actions: each one runs the editor of the root ---------------------------------------------------------------

    private act(action: Parameters<DiagramSequenceRoot['run']>[0]): void {
        if (this.disabled()) return;

        this.root.run(action);
    }

    participant(name: string, typeName: string, profile: string, x: number): void {
        const id = this.entityId();

        if (id) this.act((e) => e.updateParticipant(id, name, typeName, profile === 'actor' ? 'actor' : 'object', x));
    }

    interaction(name: string, width: number, height: number): void {
        const id = this.entityId();

        if (id) this.act((e) => e.updateInteraction(id, name, width, height));
    }

    message(sort: string, name: string, args: string, source: string, send: number, target: string, receive: number, reply: string): void {
        const id = this.entityId();

        if (id)
            this.act((e) =>
                e.updateMessage(id, { sort: sort as DiagramSequenceMessageSort, name, arguments: args, ...(reply ? { replyTo: reply } : {}) }, { send: { lifelineId: source, position: send }, receive: { lifelineId: target, position: receive } })
            );
    }

    execution(name: string, lifelineId: string, startId: string, finishId: string, offset: number): void {
        const id = this.entityId();

        if (id) this.act((e) => e.updateExecution(id, { name, offset, startId, finishId }));

        void lifelineId;
    }

    occurrence(position: number): void {
        const id = this.entityId();

        if (id) this.act((e) => e.updateOccurrence(id, position));
    }

    fragment(operator: string, name: string, coverage: string, position: number, min: number, max: string): void {
        const id = this.entityId();

        if (!id) return;

        const covered = coverage
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
        const unbounded = max.trim() === '*' || max.trim() === '' || max.trim() === 'unbounded';

        this.act((e) => e.updateFragment(id, { operator: operator as DiagramSequenceOperator, name, covered, position, ...(operator === 'loop' ? { loop: { min, max: unbounded ? ('unbounded' as const) : Number(max) } } : {}) }));
    }

    operand(guard: string, height: number): void {
        const id = this.activeOperand() || this.entityId();

        if (id) this.act((e) => e.updateOperand(id, guard, height));
    }

    addOperand(id: string, guard: string, height: number): void {
        const fragmentId = this.entityId();

        if (fragmentId) this.act((e) => e.addOperand(fragmentId, id, guard, height));
    }

    reorder(id: string, delta: number): void {
        const data = this.data();

        if (data?.kind !== 'fragment') return;

        const order = [...data.operands];
        const from = order.indexOf(id);
        const to = from + delta;

        if (from < 0 || to < 0 || to >= order.length) return;

        order.splice(to, 0, order.splice(from, 1)[0]!);
        this.act((e) => e.reorderOperands(this.entityId()!, order));
    }

    transfer(scopeId: string, delta: number): void {
        const id = this.entityId();
        const data = this.data();
        const ids = data?.kind === 'occurrence' ? [data.messageId] : id ? [id] : [];

        if (ids.length) this.act((e) => e.transfer(ids, scopeId, delta));
    }

    remove(): void {
        const id = this.entityId();

        if (id) this.act((e) => e.remove(id));
    }
}
