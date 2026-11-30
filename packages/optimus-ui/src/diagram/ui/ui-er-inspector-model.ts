import { computed, Directive, inject, InjectionToken, input, signal } from '@angular/core';
import type { DiagramConnectorRecord, DiagramEndpoint, DiagramErCardinality, DiagramErEntity, DiagramErField, DiagramErRelationship, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_ER_CARDINALITIES, readDiagramEr } from '../core/er-model';
import type { DiagramErEditor } from '../core/er-editor';
import { createDiagramId } from '../core/ids';
import { notationCommitted, type DiagramNotationOutcome } from '../core/notation-support';
import { DiagramContextPart } from './ui-base';
import { DiagramErRoot } from './ui-er-root';

type Entity = DiagramReadonly<DiagramErEntity>;
type Relationship = DiagramReadonly<DiagramErRelationship>;
type End = 'source' | 'target';
type Flag = 'primary' | 'foreign' | 'unique' | 'nullable';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** The scope of the ER inspector sections: the host provides itself under this token, so independently placed sections edit one selection. */
export const DIAGRAM_ER_INSPECTOR = new InjectionToken<DiagramErInspectorModel>('DIAGRAM_ER_INSPECTOR');

/**
 * What the ER inspector sections edit: the selected entity or relationship. Every edit becomes one typed editor call of the semantic root, so
 * permissions, history and approval apply. A setter answers whether the edit was saved; the control writes the saved value back when it was not.
 */
@Directive({ standalone: true })
export abstract class DiagramErInspectorModel extends DiagramContextPart {
    /**
     * The ID of the selected record; bind it to the first selected ID.
     * @group Props
     */
    readonly entityId = input<string | null>(null);

    protected readonly root = inject(DiagramErRoot, { optional: true });

    readonly readOnly = computed(() => this.diagram.readOnly());
    readonly disabled = computed(() => this.readOnly() || !this.root || this.root.busy());
    readonly feedback = computed(() => this.root?.status() ?? '');
    readonly warningCount = computed(() => this.root?.warnings().length ?? 0);

    readonly drafts = signal<Readonly<Record<string, string>>>({});
    readonly fieldId = signal<string | null>(null);

    /** Changes when an edit was refused, so the controls show the saved values again. */
    readonly rollback = signal(0);

    readonly flags: readonly Flag[] = ['primary', 'foreign', 'unique', 'nullable'];
    readonly kinds: DiagramErRelationship['relationship'][] = ['identifying', 'non-identifying'];
    readonly kindChoices = this.kinds.map((value) => ({ label: value, value }));
    readonly ends = ['source', 'target'] as const;
    readonly cardinalities = DIAGRAM_ER_CARDINALITIES;
    readonly cardinalityChoices = this.cardinalities.map((value) => ({ label: value, value }));

    private readonly record = computed(() => {
        const id = this.entityId();

        this.diagram.model();

        return id ? (this.diagram.store().getRecord('nodes', id) ?? this.diagram.store().getRecord('connectors', id)) : undefined;
    });

    readonly entity = computed<Entity | undefined>(() => {
        const record = this.record();
        const data = record && readDiagramEr(record);

        return data?.kind === 'entity' ? (data as Entity) : undefined;
    });

    readonly relationship = computed<Relationship | undefined>(() => {
        const record = this.record();
        const data = record && readDiagramEr(record);

        return data?.kind === 'relationship' ? (data as Relationship) : undefined;
    });

    /** The connector record of the selected relationship. */
    readonly edge = computed<DiagramReadonly<DiagramConnectorRecord> | undefined>(() => (this.relationship() ? (this.record() as DiagramReadonly<DiagramConnectorRecord>) : undefined));

    /** Every entity of the model, for the choices of a relationship end. */
    readonly entities = computed(() => {
        const model = this.diagram.model();

        return model.nodes.flatMap((n) => {
            const data = readDiagramEr(n);

            return data?.kind === 'entity' ? [{ id: n.id, data: data as Entity }] : [];
        });
    });

    readonly fieldChoices = computed(() => (this.entity()?.fields ?? []).map((f) => ({ label: f.name || f.id, value: f.id })));
    readonly activeFieldId = computed(() => this.fieldChoices().find((f) => f.value === this.fieldId())?.value ?? this.fieldChoices()[0]?.value ?? '');
    readonly activeField = computed<DiagramReadonly<DiagramErField> | undefined>(() => this.entity()?.fields.find((f) => f.id === this.activeFieldId()));
    readonly activeFieldIndex = computed(() => this.entity()?.fields.findIndex((f) => f.id === this.activeFieldId()) ?? -1);

    /** The places a relationship end can bind to: an entity, or one side of a field row. */
    readonly bindingOptions = computed(() =>
        this.entities().flatMap(({ id, data }) => [
            { key: id, label: `${data.name || id} (entity)`, nodeId: id, portId: undefined as string | undefined },
            ...data.fields.flatMap((f) => [
                { key: `${id}|${f.leftPortId}`, label: `${data.name || id} · ${f.name || f.id} (left)`, nodeId: id, portId: f.leftPortId as string | undefined },
                { key: `${id}|${f.rightPortId}`, label: `${data.name || id} · ${f.name || f.id} (right)`, nodeId: id, portId: f.rightPortId as string | undefined }
            ])
        ])
    );
    readonly bindingChoices = computed(() => this.bindingOptions().map((o) => ({ label: o.label, value: o.key })));

    draftValue(key: string, saved: string): string {
        return this.drafts()[key] ?? saved;
    }

    setDraft(key: string, value: string): void {
        this.drafts.update((d) => ({ ...d, [key]: value }));
    }

    private run(edit: (editor: DiagramErEditor) => DiagramNotationOutcome): boolean {
        let outcome: DiagramNotationOutcome | undefined;

        this.root?.run((editor) => (outcome = edit(editor)));

        const saved = notationCommitted(outcome);

        if (!saved) this.rollback.update((n) => n + 1);

        this.drafts.set({});

        return saved;
    }

    private changeEntity(mutate: (data: DiagramErEntity) => void): boolean {
        const id = this.entityId();
        const current = this.entity();

        if (!id || !current) return false;

        const next = clone(current) as DiagramErEntity;

        mutate(next);

        return this.run((editor) => editor.update(id, next));
    }

    private changeRelationship(mutate: (data: DiagramErRelationship) => void, endpoints?: { source: DiagramEndpoint; target: DiagramEndpoint }): boolean {
        const id = this.entityId();
        const current = this.relationship();

        if (!id || !current) return false;

        const next = clone(current) as DiagramErRelationship;

        mutate(next);

        return this.run((editor) => editor.updateRelationship(id, next, endpoints) as DiagramNotationOutcome);
    }

    readonly rename = (name: string): void => {
        this.changeEntity((d) => (d.name = name));
    };

    readonly collapse = (): void => {
        this.changeEntity((d) => {
            if (d.collapsed) delete d.collapsed;
            else d.collapsed = true;
        });
    };

    /** Sets the name, datatype and default text of a field; empty text removes the optional ones. */
    readonly fieldText = (id: string, name: string, datatype: string, value: string): void => {
        this.changeEntity((d) => {
            const f = d.fields.find((x) => x.id === id);

            if (!f) return;

            f.name = name;

            if (datatype) f.datatype = datatype;
            else delete f.datatype;

            if (value) f.default = value;
            else delete f.default;
        });
    };

    readonly setFieldFlag = (id: string, flag: Flag, value: boolean): boolean =>
        this.changeEntity((d) => {
            const f = d.fields.find((x) => x.id === id);

            if (!f) return;

            if (flag === 'nullable') f.nullable = value;
            else if (value) f[flag] = true;
            else delete f[flag];
        });

    /** The checkbox form of {@link setFieldFlag}: the box shows the saved state again when the edit is refused. */
    readonly toggle = (id: string, flag: Flag, control?: HTMLInputElement): void => {
        const f = this.entity()?.fields.find((x) => x.id === id);
        const saved = !!f && f[flag] === true;

        if (!this.setFieldFlag(id, flag, control?.checked ?? !saved) && control) control.checked = saved;
    };

    readonly move = (index: number, delta: number): void => {
        this.changeEntity((d) => {
            const to = index + delta;

            if (to < 0 || to >= d.fields.length) return;

            d.fields.splice(to, 0, ...d.fields.splice(index, 1));
        });
    };

    readonly remove = (id: string): void => {
        this.changeEntity((d) => (d.fields = d.fields.filter((f) => f.id !== id)));
    };

    /** Adds a nullable field with identities that are free in the whole model. */
    readonly add = (): void => {
        const model = this.diagram.model();
        const used = new Set<string>([...model.nodes.flatMap((n) => [n.id, ...n.ports.map((p) => p.id), ...(n.compartments ?? []).flatMap((c) => [c.id, ...c.rows.map((r) => r.id)])]), ...model.connectors.map((c) => c.id)]);

        this.changeEntity((d) => {
            const id = createDiagramId(`${this.entityId()}:field`, used);

            d.fields.push({ id, name: '', leftPortId: `${id}:left`, rightPortId: `${id}:right`, nullable: true });
            this.fieldId.set(id);
        });
    };

    readonly renameRelationship = (name: string): void => {
        this.changeRelationship((d) => {
            if (name) d.name = name;
            else delete d.name;
        });
    };

    readonly relationshipKind = (kind: DiagramErRelationship['relationship']): void => {
        this.changeRelationship((d) => (d.relationship = kind));
    };

    readonly roleChange = (end: End, role: string): void => {
        this.changeRelationship((d) => {
            if (role) d[end].role = role;
            else delete d[end].role;
        });
    };

    readonly cardinalityChange = (end: End, cardinality: DiagramErCardinality): void => {
        this.changeRelationship((d) => (d[end].cardinality = cardinality));
    };

    /** The key of the option an end is bound to now. */
    readonly currentBinding = (end: End): string => {
        const endpoint = this.edge()?.[end];

        return endpoint?.kind === 'node' ? (endpoint.portId ? `${endpoint.nodeId}|${endpoint.portId}` : endpoint.nodeId) : '';
    };

    readonly bindChoice = (end: End, key: string): void => {
        const option = this.bindingOptions().find((o) => o.key === key);

        if (option) this.bind(end, option.nodeId, option.portId);
    };

    /** Rebinds one end of the selected relationship to an entity or a field row; the relationship data stays. */
    readonly bind = (end: End, nodeId: string, portId?: string): void => {
        const edge = this.edge();

        if (!edge) return;

        const replace: DiagramEndpoint = { kind: 'node', nodeId, ...(portId ? { portId } : {}) };
        const keep = (side: End) => structuredClone(edge[side]) as DiagramEndpoint;

        this.changeRelationship(() => undefined, { source: end === 'source' ? replace : keep('source'), target: end === 'target' ? replace : keep('target') });
    };
}
