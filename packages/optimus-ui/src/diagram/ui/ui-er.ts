import { ChangeDetectionStrategy, Component, Directive, forwardRef, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';
import { DIAGRAM_ER_INSPECTOR, DiagramErInspectorModel } from './ui-er-inspector-model';

let nextId = 0;

/** The base of the ER inspector sections: they edit the selection of the nearest `p-diagram-er-inspector-ui`. */
abstract class ErSection extends DiagramUIPart {
    readonly inspector = inject(DIAGRAM_ER_INSPECTOR);

    protected readonly id = `p-diagram-er-${++nextId}`;

    /** The checkbox of a boolean model needs the saved state written back when the edit is refused. */
    readonly reconcileCheckbox = (model: { control?: { setValue(value: unknown): void } | null }, committed: boolean, host: HTMLElement): void => {
        model.control?.setValue(committed);

        const input = host.querySelector<HTMLInputElement>('input[type="checkbox"]');

        if (input) input.checked = committed;
    };

    protected label(flag: string): string {
        return flag === 'nullable' ? 'Nullable' : flag.charAt(0).toUpperCase() + flag.slice(1);
    }
}

/**
 * The name of the selected entity and the collapsing of its fields.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-entity-ui',
    exportAs: 'pDiagramErEntityUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, ButtonModule],
    template: `
        @if (inspector.entity(); as entity) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Entity" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="entity.name" [disabled]="inspector.disabled()" (change)="inspector.rename($any($event.target).value)" />
                    </div>
                    <div class="p-diagram-actions">
                        <p-button size="small" severity="secondary" [outlined]="true" [label]="entity.collapsed ? 'Expand fields' : 'Collapse fields'" [disabled]="inspector.disabled()" (onClick)="inspector.collapse()" />
                    </div>
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-er-entity-ui', 'data-scope': 'diagramui', 'data-part': 'er-entity' }
})
export class DiagramErEntityUI extends ErSection {}

/**
 * The ordered fields of the selected entity: choose a field, then rename it, set its datatype and default, mark it as a key, unique or
 * nullable, reorder it, add a field or remove one.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-fields-ui',
    exportAs: 'pDiagramErFieldsUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select, Checkbox, ButtonModule],
    template: `
        @if (inspector.entity(); as entity) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Fields" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-field'">Field</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [inputId]="id + '-field'"
                            placeholder="No fields"
                            [options]="inspector.fieldChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="inspector.activeFieldId() || null"
                            (ngModelChange)="inspector.fieldId.set($event)"
                        />
                    </div>
                    <div class="p-diagram-actions">
                        <p-button size="small" severity="secondary" [outlined]="true" label="Add field" [disabled]="inspector.disabled()" (onClick)="inspector.add()" />
                        @if (inspector.activeField(); as field) {
                            <p-button
                                icon="pi pi-arrow-up"
                                size="small"
                                severity="secondary"
                                [text]="true"
                                [rounded]="true"
                                ariaLabel="Move field earlier"
                                [disabled]="inspector.disabled() || inspector.activeFieldIndex() === 0"
                                (onClick)="inspector.move(inspector.activeFieldIndex(), -1)"
                            />
                            <p-button
                                icon="pi pi-arrow-down"
                                size="small"
                                severity="secondary"
                                [text]="true"
                                [rounded]="true"
                                ariaLabel="Move field later"
                                [disabled]="inspector.disabled() || inspector.activeFieldIndex() === entity.fields.length - 1"
                                (onClick)="inspector.move(inspector.activeFieldIndex(), 1)"
                            />
                            <p-button icon="pi pi-trash" size="small" severity="secondary" [text]="true" [rounded]="true" ariaLabel="Remove field" [disabled]="inspector.disabled()" (onClick)="inspector.remove(field.id)" />
                        }
                    </div>
                    @if (inspector.activeField(); as field) {
                        @for (key of [field.id + ':' + round]; track key) {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                                <input #name pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="field.name" [disabled]="inspector.disabled()" (change)="inspector.fieldText(field.id, name.value, type.value, value.value)" />
                            </div>
                            <div class="p-diagram-grid">
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-type'">Datatype</label>
                                    <input #type pInputText class="p-inputtext-sm" [id]="id + '-type'" [value]="field.datatype ?? ''" [disabled]="inspector.disabled()" (change)="inspector.fieldText(field.id, name.value, type.value, value.value)" />
                                </div>
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-default'">Default</label>
                                    <input
                                        #value
                                        pInputText
                                        class="p-inputtext-sm"
                                        [id]="id + '-default'"
                                        [value]="field.default ?? ''"
                                        [disabled]="inspector.disabled()"
                                        (change)="inspector.fieldText(field.id, name.value, type.value, value.value)"
                                    />
                                </div>
                            </div>
                            <div class="p-diagram-actions">
                                @for (flag of inspector.flags; track flag) {
                                    <label class="p-diagram-inline">
                                        <p-checkbox [binary]="true" [inputId]="id + '-' + flag" [ngModel]="field[flag] === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setFieldFlag(field.id, flag, $event)" />
                                        <span>{{ label(flag) }}</span>
                                    </label>
                                }
                            </div>
                        }
                    }
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-er-fields-ui', 'data-scope': 'diagramui', 'data-part': 'er-fields' }
})
export class DiagramErFieldsUI extends ErSection {}

/**
 * The name and kind of the selected relationship.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-relationship-ui',
    exportAs: 'pDiagramErRelationshipUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select],
    template: `
        @if (inspector.relationship(); as relationship) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Relationship" [toggleable]="true">
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                            <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="relationship.name ?? ''" [disabled]="inspector.disabled()" (change)="inspector.renameRelationship($any($event.target).value)" />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-kind'">Kind</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-kind'"
                                [options]="inspector.kindChoices"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="relationship.relationship"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.relationshipKind($event)"
                            />
                        </div>
                    </div>
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-er-relationship-ui', 'data-scope': 'diagramui', 'data-part': 'er-relationship' }
})
export class DiagramErRelationshipUI extends ErSection {}

/**
 * The role, cardinality and bound entity or field row of each end of the selected relationship.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-relationship-ends-ui',
    exportAs: 'pDiagramErRelationshipEndsUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select],
    template: `
        @if (inspector.relationship(); as relationship) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Ends" [toggleable]="true">
                    @for (end of inspector.ends; track end) {
                        <div class="p-diagram-grid">
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-' + end + '-role'">{{ end === 'source' ? 'Source role' : 'Target role' }}</label>
                                <input pInputText class="p-inputtext-sm" [id]="id + '-' + end + '-role'" [value]="relationship[end].role ?? ''" [disabled]="inspector.disabled()" (change)="inspector.roleChange(end, $any($event.target).value)" />
                            </div>
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-' + end + '-cardinality'">{{ end === 'source' ? 'Source cardinality' : 'Target cardinality' }}</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-' + end + '-cardinality'"
                                    [options]="inspector.cardinalityChoices"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="relationship[end].cardinality"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.cardinalityChange(end, $event)"
                                />
                            </div>
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-' + end + '-bind'">{{ end === 'source' ? 'Source binding' : 'Target binding' }}</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [filter]="true"
                                [inputId]="id + '-' + end + '-bind'"
                                [options]="inspector.bindingChoices()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="inspector.currentBinding(end)"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.bindChoice(end, $event)"
                            />
                        </div>
                    }
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-er-relationship-ends-ui', 'data-scope': 'diagramui', 'data-part': 'er-relationship-ends' }
})
export class DiagramErRelationshipEndsUI extends ErSection {}

/**
 * The latest message about an edit and the number of completeness warnings.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-status-ui',
    exportAs: 'pDiagramErStatusUI',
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
    host: { class: 'p-diagram-er-status-ui', 'data-scope': 'diagramui', 'data-part': 'er-status' }
})
export class DiagramErStatusUI extends ErSection {}

/**
 * The complete ER inspector: an editable form for the selected entity or relationship, built from independently placeable sections. Bind
 * `entityId` to the first selected record, and keep it inside `p-diagram-er-root`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-inspector-ui',
    exportAs: 'pDiagramErInspectorUI',
    standalone: true,
    imports: [DiagramErEntityUI, DiagramErFieldsUI, DiagramErRelationshipUI, DiagramErRelationshipEndsUI, DiagramErStatusUI],
    template: `
        @if (entity() || relationship()) {
            <p-diagram-er-entity-ui />
            <p-diagram-er-fields-ui />
            <p-diagram-er-relationship-ui />
            <p-diagram-er-relationship-ends-ui />
        } @else {
            <p class="p-diagram-notation-empty">Select an ER entity or relationship.</p>
        }
        <p-diagram-er-status-ui />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_ER_INSPECTOR, useExisting: forwardRef(() => DiagramErInspectorUI) }],
    host: { class: 'p-diagram-er-inspector-ui p-diagram-notation-inspector-ui', 'data-scope': 'diagramui', 'data-part': 'er-inspector' }
})
export class DiagramErInspectorUI extends DiagramErInspectorModel {
    /** The checkbox of a boolean model needs the saved state written back when the edit is refused. */
    readonly reconcileCheckbox = (model: { control?: { setValue(value: unknown): void } | null }, committed: boolean, host: HTMLElement): void => {
        model.control?.setValue(committed);

        const input = host.querySelector<HTMLInputElement>('input[type="checkbox"]');

        if (input) input.checked = committed;
    };
}

/**
 * A shared inspector scope for sections you place yourself: put it on any element, bind `entityId`, and the Er sections inside it edit
 * that one selection. Keep it inside `p-diagram-er-root`.
 * @group Directives
 */
@Directive({
    selector: '[pDiagramErInspectorHost]',
    exportAs: 'pDiagramErInspectorHost',
    standalone: true,
    providers: [DiagramUIStyle, { provide: DIAGRAM_ER_INSPECTOR, useExisting: forwardRef(() => DiagramErInspectorHost) }]
})
export class DiagramErInspectorHost extends DiagramErInspectorModel {}
