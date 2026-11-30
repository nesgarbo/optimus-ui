import { computed, Directive, inject, InjectionToken, input, signal } from '@angular/core';
import type { DiagramReadonly, DiagramUmlClassifier, DiagramUmlRelationship, DiagramUmlRow, DiagramUmlVisibility } from '@openng/optimus-ui/types/diagram';
import { createDiagramId } from '../core/ids';
import { notationCommitted, type DiagramNotationOutcome } from '../core/notation-support';
import { UML_RELATIONSHIPS, UML_VISIBILITIES, readDiagramUml } from '../core/uml-model';
import type { DiagramUmlEditor } from '../core/uml-editor';
import { DiagramContextPart } from './ui-base';
import { DiagramUmlRoot } from './ui-uml-root';

type Classifier = DiagramReadonly<DiagramUmlClassifier>;
type Relationship = DiagramReadonly<DiagramUmlRelationship>;
type End = 'source' | 'target';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** The scope of the UML inspector sections: the host provides itself under this token, so independently placed sections edit one selection. */
export const DIAGRAM_UML_INSPECTOR = new InjectionToken<DiagramUmlInspectorModel>('DIAGRAM_UML_INSPECTOR');

/**
 * What the UML inspector sections edit: the selected classifier or relationship. Every edit becomes one typed editor call of the semantic
 * root, so permissions, history and approval apply. A setter answers whether the edit was saved; the control writes the saved value back
 * when it was not.
 */
@Directive({ standalone: true })
export abstract class DiagramUmlInspectorModel extends DiagramContextPart {
    /**
     * The ID of the selected record; bind it to the first selected ID.
     * @group Props
     */
    readonly entityId = input<string | null>(null);

    protected readonly root = inject(DiagramUmlRoot, { optional: true });

    readonly readOnly = computed(() => this.diagram.readOnly());
    readonly disabled = computed(() => this.readOnly() || !this.root || this.root.busy());
    readonly feedback = computed(() => this.root?.status() ?? '');
    readonly warningCount = computed(() => this.root?.warnings().length ?? 0);

    /** Unsaved field text by key. The controls refresh it from the saved record when the model, the selection or the feedback changes. */
    readonly drafts = signal<Readonly<Record<string, string>>>({});
    readonly compartmentId = signal<string | null>(null);
    readonly rowId = signal<string | null>(null);

    /** Changes when an edit was refused, so the controls show the saved values again. */
    readonly rollback = signal(0);

    readonly visibilities = UML_VISIBILITIES;
    readonly relationshipKinds: DiagramUmlRelationship['relationship'][] = [...UML_RELATIONSHIPS];
    readonly relationshipChoices = this.relationshipKinds.map((value) => ({ label: value, value }));
    readonly ends = ['source', 'target'] as const;

    private readonly record = computed(() => {
        const id = this.entityId();

        this.diagram.model();

        return id ? (this.diagram.store().getRecord('nodes', id) ?? this.diagram.store().getRecord('connectors', id)) : undefined;
    });

    readonly classifier = computed<Classifier | undefined>(() => {
        const record = this.record();
        const data = record && readDiagramUml(record);

        return data && data.kind !== 'relationship' ? (data as Classifier) : undefined;
    });

    readonly relationship = computed<Relationship | undefined>(() => {
        const record = this.record();
        const data = record && readDiagramUml(record);

        return data?.kind === 'relationship' ? (data as Relationship) : undefined;
    });

    readonly compartmentChoices = computed(() => (this.classifier()?.compartments ?? []).map((c) => ({ label: c.kind, value: c.id })));
    readonly activeCompartmentId = computed(() => {
        const choices = this.compartmentChoices();

        return choices.find((c) => c.value === this.compartmentId())?.value ?? choices[0]?.value ?? '';
    });
    readonly activeCompartment = computed(() => this.classifier()?.compartments.find((c) => c.id === this.activeCompartmentId()));
    readonly rowChoices = computed(() => (this.activeCompartment()?.rows ?? []).map((r) => ({ label: r.name || r.id, value: r.id })));
    readonly activeRowId = computed(() => this.rowChoices().find((r) => r.value === this.rowId())?.value ?? this.rowChoices()[0]?.value ?? '');
    readonly activeRow = computed<DiagramReadonly<DiagramUmlRow> | undefined>(() => this.activeCompartment()?.rows.find((r) => r.id === this.activeRowId()));
    readonly activeRowIndex = computed(() => this.activeCompartment()?.rows.findIndex((r) => r.id === this.activeRowId()) ?? -1);

    /** The visibilities a member can take: an interface has only public ones. */
    readonly visibilityChoices = computed(() => this.visibilities.map((value) => ({ label: value, value, disabled: this.classifier()?.kind === 'interface' && value !== 'public' })));

    draftValue(key: string, saved: string): string {
        return this.drafts()[key] ?? saved;
    }

    setDraft(key: string, value: string): void {
        this.drafts.update((d) => ({ ...d, [key]: value }));
    }

    /** Runs an edit through the root and answers whether it committed. */
    private run(edit: (editor: DiagramUmlEditor) => DiagramNotationOutcome): boolean {
        let outcome: DiagramNotationOutcome | undefined;

        this.root?.run((editor) => (outcome = edit(editor)));

        const saved = notationCommitted(outcome);

        if (!saved) this.rollback.update((n) => n + 1);

        this.drafts.set({});

        return saved;
    }

    private changeClassifier(mutate: (data: DiagramUmlClassifier) => void): boolean {
        const id = this.entityId();
        const current = this.classifier();

        if (!id || !current) return false;

        const next = clone(current) as DiagramUmlClassifier;

        mutate(next);

        return this.run((editor) => editor.update(id, next));
    }

    private changeRelationship(mutate: (data: DiagramUmlRelationship) => void): boolean {
        const id = this.entityId();
        const current = this.relationship();

        if (!id || !current) return false;

        const next = clone(current) as DiagramUmlRelationship;

        mutate(next);

        return this.run((editor) => editor.updateRelationship(id, next) as DiagramNotationOutcome);
    }

    private row(data: DiagramUmlClassifier, id: string): DiagramUmlRow | undefined {
        return data.compartments.flatMap((c) => c.rows).find((r) => r.id === id);
    }

    readonly rename = (name: string, stereotype: string): void => {
        this.changeClassifier((d) => {
            d.name = name;

            if (stereotype) d.stereotype = stereotype;
            else delete d.stereotype;
        });
    };

    readonly setAbstract = (value: boolean): boolean =>
        this.changeClassifier((d) => {
            if (value) d.abstract = true;
            else delete d.abstract;
        });

    /** The checkbox form of {@link setAbstract}: the box shows the saved state again when the edit is refused. */
    readonly abstract = (control?: HTMLInputElement): void => {
        const saved = this.classifier()?.abstract === true;

        if (!this.setAbstract(control?.checked ?? !saved) && control) control.checked = saved;
    };

    readonly collapse = (id: string): void => {
        this.changeClassifier((d) => {
            const c = d.compartments.find((x) => x.id === id);

            if (!c) return;

            if (c.collapsed) delete c.collapsed;
            else c.collapsed = true;
        });
    };

    readonly rowRename = (id: string, name: string): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (r) r.name = name;
        });
    };

    /** Sets the type and default text of an attribute; empty text removes them. */
    readonly attribute = (id: string, type: string, value: string): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (r?.kind !== 'attribute') return;

            if (type) r.type = type;
            else delete r.type;

            if (value) r.default = value;
            else delete r.default;
        });
    };

    readonly returnTypeChange = (id: string, value: string): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (r?.kind !== 'operation') return;

            if (value) r.returnType = value;
            else delete r.returnType;
        });
    };

    readonly visibilityChange = (id: string, visibility: DiagramUmlVisibility): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (r && r.kind !== 'literal') r.visibility = visibility;
        });
    };

    readonly setFlag = (id: string, flag: 'static' | 'abstract', value: boolean): boolean =>
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (!r || r.kind === 'literal' || (flag === 'abstract' && r.kind !== 'operation')) return;

            if (value) (r as unknown as Record<string, unknown>)[flag] = true;
            else delete (r as unknown as Record<string, unknown>)[flag];
        });

    readonly flag = (id: string, flag: 'static' | 'abstract', control?: HTMLInputElement): void => {
        const row = this.classifier()
            ?.compartments.flatMap((c) => c.rows)
            .find((r) => r.id === id);
        const saved = !!row && row.kind !== 'literal' && (row as unknown as Record<string, unknown>)[flag] === true;

        if (!this.setFlag(id, flag, control?.checked ?? !saved) && control) control.checked = saved;
    };

    readonly addParameter = (id: string): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (r?.kind === 'operation') r.parameters.push({ name: `parameter${r.parameters.length + 1}` });
        });
    };

    readonly parameterChange = (id: string, index: number, name: string, type: string): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);
            const p = r?.kind === 'operation' ? r.parameters[index] : undefined;

            if (!p) return;

            p.name = name;

            if (type) p.type = type;
            else delete p.type;
        });
    };

    readonly removeParameter = (id: string, index: number): void => {
        this.changeClassifier((d) => {
            const r = this.row(d, id);

            if (r?.kind === 'operation') r.parameters.splice(index, 1);
        });
    };

    /** Moves the row at `index` of a compartment up or down. */
    readonly move = (id: string, index: number, delta: number): void => {
        this.changeClassifier((d) => {
            const rows = d.compartments.find((c) => c.id === id)?.rows;
            const to = index + delta;

            if (!rows || to < 0 || to >= rows.length) return;

            rows.splice(to, 0, ...rows.splice(index, 1));
        });
    };

    readonly remove = (id: string): void => {
        this.changeClassifier((d) => {
            for (const c of d.compartments) c.rows = c.rows.filter((r) => r.id !== id) as typeof c.rows;
        });
    };

    /** Adds a row to a compartment, with identities that are free in the whole model. */
    readonly add = (compartmentId: string): void => {
        const model = this.diagram.model();
        const used = new Set<string>([...model.nodes.flatMap((n) => [n.id, ...n.ports.map((p) => p.id), ...(n.compartments ?? []).flatMap((c) => [c.id, ...c.rows.map((r) => r.id)])]), ...model.connectors.map((c) => c.id)]);

        this.changeClassifier((d) => {
            const c = d.compartments.find((x) => x.id === compartmentId);

            if (!c) return;

            const base = `${this.entityId()}:${c.kind === 'literals' ? 'literal' : c.kind === 'attributes' ? 'attribute' : 'operation'}`;
            const id = createDiagramId(base, used);
            const identity = { id, name: '', leftPortId: `${id}:left`, rightPortId: `${id}:right` };

            if (c.kind === 'attributes') c.rows.push({ ...identity, kind: 'attribute', visibility: 'public' });
            else if (c.kind === 'operations') c.rows.push({ ...identity, kind: 'operation', visibility: 'public', parameters: [] });
            else c.rows.push({ ...identity, kind: 'literal' });

            this.rowId.set(id);
        });
    };

    readonly relationshipKind = (kind: DiagramUmlRelationship['relationship']): void => {
        this.changeRelationship((d) => {
            d.relationship = kind;

            if (kind !== 'association' && kind !== 'aggregation' && kind !== 'composition') {
                delete d.source;
                delete d.target;
            }
        });
    };

    /** Sets the role and multiplicity of an end; empty text clears them. */
    readonly relationshipEnd = (end: End, role: string, multiplicity: string): void => {
        this.changeRelationship((d) => {
            const next = { ...(d[end] ?? {}) } as NonNullable<DiagramUmlRelationship['source']>;

            if (role) next.role = role;
            else delete next.role;

            if (multiplicity) next.multiplicity = multiplicity;
            else delete next.multiplicity;

            if (Object.keys(next).length) d[end] = next;
            else delete d[end];
        });
    };

    readonly setNavigable = (end: End, value: boolean): boolean =>
        this.changeRelationship((d) => {
            const next = { ...(d[end] ?? {}) } as NonNullable<DiagramUmlRelationship['source']>;

            if (value) next.navigable = true;
            else delete next.navigable;

            if (Object.keys(next).length) d[end] = next;
            else delete d[end];
        });

    readonly navigate = (end: End, control?: HTMLInputElement): void => {
        const saved = this.relationship()?.[end]?.navigable === true;

        if (!this.setNavigable(end, control?.checked ?? !saved) && control) control.checked = saved;
    };
}
