import { ChangeDetectionStrategy, Component, Directive, forwardRef, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';
import { DIAGRAM_UML_INSPECTOR, DiagramUmlInspectorModel } from './ui-uml-inspector-model';

let nextId = 0;

/** The base of the UML inspector sections: they edit the selection of the nearest `p-diagram-uml-inspector-ui`. */
abstract class UmlSection extends DiagramUIPart {
    readonly inspector = inject(DIAGRAM_UML_INSPECTOR);

    protected readonly id = `p-diagram-uml-${++nextId}`;

    /** The checkbox of a boolean model needs the saved state written back when the edit is refused. */
    readonly reconcileCheckbox = (model: { control?: { setValue(value: unknown): void } | null }, committed: boolean, host: HTMLElement): void => {
        model.control?.setValue(committed);

        const input = host.querySelector<HTMLInputElement>('input[type="checkbox"]');

        if (input) input.checked = committed;
    };
}

/**
 * The name, stereotype and abstract flag of the selected classifier, and the collapsing of its compartments.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-classifier-ui',
    exportAs: 'pDiagramUmlClassifierUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Checkbox, ButtonModule],
    template: `
        @if (inspector.classifier(); as classifier) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" [legend]="'Classifier · ' + classifier.kind" [toggleable]="true">
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                            <input #name pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="classifier.name" [disabled]="inspector.disabled()" (change)="inspector.rename(name.value, stereotype.value)" />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-stereotype'">Stereotype</label>
                            <input #stereotype pInputText class="p-inputtext-sm" [id]="id + '-stereotype'" [value]="classifier.stereotype ?? ''" [disabled]="inspector.disabled()" (change)="inspector.rename(name.value, stereotype.value)" />
                        </div>
                    </div>
                    @if (classifier.kind === 'class') {
                        <label class="p-diagram-field p-diagram-inline">
                            <p-checkbox [binary]="true" [inputId]="id + '-abstract'" [ngModel]="classifier.abstract === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setAbstract($event)" />
                            <span>Abstract</span>
                        </label>
                    }
                    <div class="p-diagram-actions">
                        @for (compartment of classifier.compartments; track compartment.id) {
                            <p-button
                                size="small"
                                severity="secondary"
                                [outlined]="true"
                                [label]="(compartment.collapsed ? 'Expand ' : 'Collapse ') + compartment.kind"
                                [disabled]="inspector.disabled()"
                                (onClick)="inspector.collapse(compartment.id)"
                            />
                        }
                    </div>
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-uml-classifier-ui', 'data-scope': 'diagramui', 'data-part': 'uml-classifier' }
})
export class DiagramUmlClassifierUI extends UmlSection {}

/**
 * The ordered members of the selected classifier: choose a compartment and a row, then rename, retype, reorder, flag, add or remove it, and
 * edit the ordered parameters of an operation.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-members-ui',
    exportAs: 'pDiagramUmlMembersUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select, Checkbox, ButtonModule],
    template: `
        @if (inspector.classifier(); as classifier) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Members" [toggleable]="true">
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-compartment'">Compartment</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-compartment'"
                                [options]="inspector.compartmentChoices()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="inspector.activeCompartmentId()"
                                (ngModelChange)="inspector.compartmentId.set($event)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-row'">Row</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-row'"
                                placeholder="No rows"
                                [options]="inspector.rowChoices()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="inspector.activeRowId() || null"
                                (ngModelChange)="inspector.rowId.set($event)"
                            />
                        </div>
                    </div>
                    <div class="p-diagram-actions">
                        <p-button size="small" severity="secondary" [outlined]="true" label="Add row" [disabled]="inspector.disabled()" (onClick)="inspector.add(inspector.activeCompartmentId())" />
                        @if (inspector.activeRow(); as row) {
                            <p-button
                                icon="pi pi-arrow-up"
                                size="small"
                                severity="secondary"
                                [text]="true"
                                [rounded]="true"
                                ariaLabel="Move row earlier"
                                [disabled]="inspector.disabled() || inspector.activeRowIndex() === 0"
                                (onClick)="inspector.move(inspector.activeCompartmentId(), inspector.activeRowIndex(), -1)"
                            />
                            <p-button
                                icon="pi pi-arrow-down"
                                size="small"
                                severity="secondary"
                                [text]="true"
                                [rounded]="true"
                                ariaLabel="Move row later"
                                [disabled]="inspector.disabled() || inspector.activeRowIndex() === (inspector.activeCompartment()?.rows?.length ?? 0) - 1"
                                (onClick)="inspector.move(inspector.activeCompartmentId(), inspector.activeRowIndex(), 1)"
                            />
                            <p-button icon="pi pi-trash" size="small" severity="secondary" [text]="true" [rounded]="true" ariaLabel="Remove row" [disabled]="inspector.disabled()" (onClick)="inspector.remove(row.id)" />
                        }
                    </div>
                    @if (inspector.activeRow(); as row) {
                        @for (key of [row.id + ':' + round]; track key) {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-rowname'">Name</label>
                                <input pInputText class="p-inputtext-sm" [id]="id + '-rowname'" [value]="row.name" [disabled]="inspector.disabled()" (change)="inspector.rowRename(row.id, $any($event.target).value)" />
                            </div>
                            @if (row.kind === 'attribute') {
                                <div class="p-diagram-grid">
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-type'">Type</label>
                                        <input #type pInputText class="p-inputtext-sm" [id]="id + '-type'" [value]="row.type ?? ''" [disabled]="inspector.disabled()" (change)="inspector.attribute(row.id, type.value, value.value)" />
                                    </div>
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-default'">Default</label>
                                        <input #value pInputText class="p-inputtext-sm" [id]="id + '-default'" [value]="row.default ?? ''" [disabled]="inspector.disabled()" (change)="inspector.attribute(row.id, type.value, value.value)" />
                                    </div>
                                </div>
                            }
                            @if (row.kind !== 'literal') {
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-visibility'">Visibility</label>
                                    <p-select
                                        size="small"
                                        appendTo="body"
                                        [inputId]="id + '-visibility'"
                                        [options]="inspector.visibilityChoices()"
                                        optionLabel="label"
                                        optionValue="value"
                                        optionDisabled="disabled"
                                        [ngModel]="row.visibility"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="inspector.visibilityChange(row.id, $event)"
                                    />
                                </div>
                                <div class="p-diagram-actions">
                                    <label class="p-diagram-inline">
                                        <p-checkbox [binary]="true" [inputId]="id + '-static'" [ngModel]="row.static === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setFlag(row.id, 'static', $event)" />
                                        <span>Static</span>
                                    </label>
                                    @if (row.kind === 'operation') {
                                        <label class="p-diagram-inline">
                                            <p-checkbox [binary]="true" [inputId]="id + '-abstract'" [ngModel]="row.abstract === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setFlag(row.id, 'abstract', $event)" />
                                            <span>Abstract</span>
                                        </label>
                                    }
                                </div>
                            }
                            @if (row.kind === 'operation') {
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-return'">Return type</label>
                                    <input pInputText class="p-inputtext-sm" [id]="id + '-return'" [value]="row.returnType ?? ''" [disabled]="inspector.disabled()" (change)="inspector.returnTypeChange(row.id, $any($event.target).value)" />
                                </div>
                                <span class="p-diagram-field-label">Parameters</span>
                                @for (parameter of row.parameters; track parameter; let i = $index) {
                                    <div class="p-diagram-uml-parameter">
                                        <input
                                            #pname
                                            pInputText
                                            class="p-inputtext-sm"
                                            [attr.aria-label]="'Parameter ' + (i + 1) + ' name'"
                                            [value]="parameter.name"
                                            [disabled]="inspector.disabled()"
                                            (change)="inspector.parameterChange(row.id, i, pname.value, ptype.value)"
                                        />
                                        <input
                                            #ptype
                                            pInputText
                                            class="p-inputtext-sm"
                                            [attr.aria-label]="'Parameter ' + (i + 1) + ' type'"
                                            placeholder="type"
                                            [value]="parameter.type ?? ''"
                                            [disabled]="inspector.disabled()"
                                            (change)="inspector.parameterChange(row.id, i, pname.value, ptype.value)"
                                        />
                                        <p-button
                                            icon="pi pi-times"
                                            size="small"
                                            severity="secondary"
                                            [text]="true"
                                            [rounded]="true"
                                            [ariaLabel]="'Remove parameter ' + (i + 1)"
                                            [disabled]="inspector.disabled()"
                                            (onClick)="inspector.removeParameter(row.id, i)"
                                        />
                                    </div>
                                }
                                <div class="p-diagram-actions">
                                    <p-button size="small" severity="secondary" [outlined]="true" label="Add parameter" [disabled]="inspector.disabled() || row.parameters.length >= 16" (onClick)="inspector.addParameter(row.id)" />
                                </div>
                            }
                        }
                    }
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-uml-members-ui', 'data-scope': 'diagramui', 'data-part': 'uml-members' }
})
export class DiagramUmlMembersUI extends UmlSection {}

/**
 * The kind of the selected relationship.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-relationship-ui',
    exportAs: 'pDiagramUmlRelationshipUI',
    standalone: true,
    imports: [FormsModule, Fieldset, Select],
    template: `
        @if (inspector.relationship(); as relationship) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Relationship" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-kind'">Kind</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [inputId]="id + '-kind'"
                            [options]="inspector.relationshipChoices"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="relationship.relationship"
                            [disabled]="inspector.disabled()"
                            (ngModelChange)="inspector.relationshipKind($event)"
                        />
                    </div>
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-uml-relationship-ui', 'data-scope': 'diagramui', 'data-part': 'uml-relationship' }
})
export class DiagramUmlRelationshipUI extends UmlSection {}

/**
 * The role, multiplicity and navigability of each end of the selected relationship.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-relationship-ends-ui',
    exportAs: 'pDiagramUmlRelationshipEndsUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Checkbox],
    template: `
        @if (inspector.relationship(); as relationship) {
            @if (['association', 'aggregation', 'composition'].includes(relationship.relationship)) {
                @for (round of [inspector.rollback()]; track round) {
                    <p-fieldset class="p-diagram-section" legend="Ends" [toggleable]="true">
                        @for (end of inspector.ends; track end) {
                            <div class="p-diagram-grid">
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-' + end + '-role'">{{ end === 'source' ? 'Source role' : 'Target role' }}</label>
                                    <input
                                        #role
                                        pInputText
                                        class="p-inputtext-sm"
                                        [id]="id + '-' + end + '-role'"
                                        [value]="relationship[end]?.role ?? ''"
                                        [disabled]="inspector.disabled()"
                                        (change)="inspector.relationshipEnd(end, role.value, multiplicity.value)"
                                    />
                                </div>
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-' + end + '-multiplicity'">{{ end === 'source' ? 'Source multiplicity' : 'Target multiplicity' }}</label>
                                    <input
                                        #multiplicity
                                        pInputText
                                        class="p-inputtext-sm"
                                        [id]="id + '-' + end + '-multiplicity'"
                                        [value]="relationship[end]?.multiplicity ?? ''"
                                        [disabled]="inspector.disabled()"
                                        (change)="inspector.relationshipEnd(end, role.value, multiplicity.value)"
                                    />
                                </div>
                            </div>
                            <label class="p-diagram-field p-diagram-inline">
                                <p-checkbox [binary]="true" [inputId]="id + '-' + end + '-navigable'" [ngModel]="relationship[end]?.navigable === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setNavigable(end, $event)" />
                                <span>{{ end === 'source' ? 'Source navigable' : 'Target navigable' }}</span>
                            </label>
                        }
                    </p-fieldset>
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-uml-relationship-ends-ui', 'data-scope': 'diagramui', 'data-part': 'uml-relationship-ends' }
})
export class DiagramUmlRelationshipEndsUI extends UmlSection {}

/**
 * The latest message about an edit and the number of completeness warnings.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-status-ui',
    exportAs: 'pDiagramUmlStatusUI',
    standalone: true,
    template: `
        <div class="p-diagram-notation-status-block" role="status">
            <span>{{ inspector.feedback() }}</span>
            <span>{{ inspector.warningCount() }} completeness warning{{ inspector.warningCount() === 1 ? '' : 's' }}</span>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-uml-status-ui', 'data-scope': 'diagramui', 'data-part': 'uml-status' }
})
export class DiagramUmlStatusUI extends UmlSection {}

/**
 * The complete UML inspector: an editable form for the selected classifier or relationship, built from independently placeable sections.
 * Bind `entityId` to the first selected record, and keep it inside `p-diagram-uml-root`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-inspector-ui',
    exportAs: 'pDiagramUmlInspectorUI',
    standalone: true,
    imports: [DiagramUmlClassifierUI, DiagramUmlMembersUI, DiagramUmlRelationshipUI, DiagramUmlRelationshipEndsUI, DiagramUmlStatusUI],
    template: `
        @if (classifier() || relationship()) {
            <p-diagram-uml-classifier-ui />
            <p-diagram-uml-members-ui />
            <p-diagram-uml-relationship-ui />
            <p-diagram-uml-relationship-ends-ui />
        } @else {
            <p class="p-diagram-notation-empty">Select a supported classifier or relationship.</p>
        }
        <p-diagram-uml-status-ui />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_UML_INSPECTOR, useExisting: forwardRef(() => DiagramUmlInspectorUI) }],
    host: { class: 'p-diagram-uml-inspector-ui p-diagram-notation-inspector-ui', 'data-scope': 'diagramui', 'data-part': 'uml-inspector' }
})
export class DiagramUmlInspectorUI extends DiagramUmlInspectorModel {
    /** The checkbox of a boolean model needs the saved state written back when the edit is refused. */
    readonly reconcileCheckbox = (model: { control?: { setValue(value: unknown): void } | null }, committed: boolean, host: HTMLElement): void => {
        model.control?.setValue(committed);

        const input = host.querySelector<HTMLInputElement>('input[type="checkbox"]');

        if (input) input.checked = committed;
    };
}

/**
 * A shared inspector scope for sections you place yourself: put it on any element, bind `entityId`, and the Uml sections inside it edit
 * that one selection. Keep it inside `p-diagram-uml-root`.
 * @group Directives
 */
@Directive({
    selector: '[pDiagramUmlInspectorHost]',
    exportAs: 'pDiagramUmlInspectorHost',
    standalone: true,
    providers: [DiagramUIStyle, { provide: DIAGRAM_UML_INSPECTOR, useExisting: forwardRef(() => DiagramUmlInspectorHost) }]
})
export class DiagramUmlInspectorHost extends DiagramUmlInspectorModel {}
