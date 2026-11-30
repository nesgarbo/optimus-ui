import { ChangeDetectionStrategy, Component, Directive, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';
import { DiagramSequenceInspectorModel } from './ui-sequence-model';

let nextId = 0;

/** The base of the form sections: the model of the nearest Sequence inspector scope and the ID prefix of its fields. */
@Directive({ standalone: true })
export abstract class DiagramSequenceSection extends DiagramUIPart {
    readonly inspector = inject(DiagramSequenceInspectorModel);
    protected readonly id = `p-diagram-sequence-${++nextId}`;

    protected text(key: string, saved: string | number | undefined): string {
        return this.inspector.draftValue(key, saved === undefined ? '' : String(saved));
    }

    protected num(key: string, saved: number): number {
        const value = Number(this.inspector.draftValue(key, String(saved)));

        return Number.isFinite(value) ? value : saved;
    }

    protected coverage(saved: readonly string[]): string[] {
        return this.inspector.draftValue('coverage', saved.join(',')).split(',').filter(Boolean);
    }
}

/**
 * The name, type and profile of a participant, or the name and size of an Interaction frame.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-identity-ui',
    exportAs: 'pDiagramSequenceIdentityUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputNumber, InputText, Select],
    template: `
        @let data = inspector.data();
        @if (data?.kind === 'participant' || data?.kind === 'interaction') {
            <p-fieldset class="p-diagram-section" [legend]="inspector.semanticLabel()" [toggleable]="true">
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                    <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="text('name', $any(data).name)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('name', $any($event.target).value)" />
                </div>
                @if (data?.kind === 'participant') {
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-type'">Type</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-type'" [value]="text('typeName', $any(data).typeName)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('typeName', $any($event.target).value)" />
                    </div>
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-profile'">Profile</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                optionLabel="label"
                                optionValue="value"
                                [inputId]="id + '-profile'"
                                [options]="inspector.profileChoices"
                                [ngModel]="inspector.draftValue('profile', $any(data).profile)"
                                [disabled]="inspector.disabled()"
                                (onChange)="inspector.setDraft('profile', $event.value)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-x'">Column X</label>
                            <p-inputnumber
                                size="small"
                                [inputId]="id + '-x'"
                                [ngModel]="num('x', inspector.column())"
                                [useGrouping]="false"
                                [maxFractionDigits]="0"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.setDraft('x', '' + $event)"
                            />
                        </div>
                    </div>
                    <p-button
                        size="small"
                        severity="secondary"
                        [outlined]="true"
                        label="Save participant"
                        [disabled]="inspector.disabled()"
                        (onClick)="inspector.participant(text('name', $any(data).name), text('typeName', $any(data).typeName), inspector.draftValue('profile', $any(data).profile), num('x', inspector.column()))"
                    />
                } @else {
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-width'">Width</label>
                            <p-inputnumber
                                size="small"
                                [inputId]="id + '-width'"
                                [ngModel]="num('width', inspector.bounds()?.width ?? 0)"
                                [useGrouping]="false"
                                [maxFractionDigits]="0"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.setDraft('width', '' + $event)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-height'">Height</label>
                            <p-inputnumber
                                size="small"
                                [inputId]="id + '-height'"
                                [ngModel]="num('height', inspector.bounds()?.height ?? 0)"
                                [useGrouping]="false"
                                [maxFractionDigits]="0"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.setDraft('height', '' + $event)"
                            />
                        </div>
                    </div>
                    <p-button
                        size="small"
                        severity="secondary"
                        [outlined]="true"
                        label="Save Interaction"
                        [disabled]="inspector.disabled()"
                        (onClick)="inspector.interaction(text('name', $any(data).name), num('width', inspector.bounds()?.width ?? 0), num('height', inspector.bounds()?.height ?? 0))"
                    />
                }
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-sequence-identity-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-identity' }
})
export class DiagramSequenceIdentityUI extends DiagramSequenceSection {}

/**
 * The description and the two ends of a message, or the position of an occurrence.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-message-ui',
    exportAs: 'pDiagramSequenceMessageUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputNumber, InputText, Select],
    template: `
        @let data = inspector.data();
        @if (data?.kind === 'message') {
            @let send = inspector.end('send');
            @let receive = inspector.end('receive');
            <p-fieldset class="p-diagram-section" legend="Message" [toggleable]="true">
                <div class="p-diagram-grid">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-sort'">Sort</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-sort'"
                            [options]="inspector.sortChoices"
                            [ngModel]="inspector.draftValue('sort', $any(data).sort)"
                            [disabled]="inspector.disabled()"
                            (onChange)="inspector.setDraft('sort', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="text('name', $any(data).name)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('name', $any($event.target).value)" />
                    </div>
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-args'">Arguments</label>
                    <input pInputText class="p-inputtext-sm" [id]="id + '-args'" [value]="text('arguments', $any(data).arguments)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('arguments', $any($event.target).value)" />
                </div>
                <div class="p-diagram-grid">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-source'">From lifeline</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-source'"
                            [options]="inspector.lifelineChoices()"
                            [ngModel]="inspector.draftValue('source', send?.lifelineId ?? '')"
                            [disabled]="inspector.disabled()"
                            (onChange)="inspector.setDraft('source', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-send'">Send position</label>
                        <p-inputnumber size="small" [inputId]="id + '-send'" [ngModel]="num('send', send?.position ?? 0)" [useGrouping]="false" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setDraft('send', '' + $event)" />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-target'">To lifeline</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-target'"
                            [options]="inspector.lifelineChoices()"
                            [ngModel]="inspector.draftValue('target', receive?.lifelineId ?? '')"
                            [disabled]="inspector.disabled()"
                            (onChange)="inspector.setDraft('target', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-receive'">Receive position</label>
                        <p-inputnumber size="small" [inputId]="id + '-receive'" [ngModel]="num('receive', receive?.position ?? 0)" [useGrouping]="false" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setDraft('receive', '' + $event)" />
                    </div>
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-reply'">Replies to</label>
                    <p-select
                        size="small"
                        appendTo="body"
                        optionLabel="label"
                        optionValue="value"
                        [inputId]="id + '-reply'"
                        [options]="inspector.callChoices()"
                        [ngModel]="inspector.draftValue('reply', $any(data).replyTo ?? '')"
                        [disabled]="inspector.disabled()"
                        (onChange)="inspector.setDraft('reply', $event.value ?? '')"
                    />
                </div>
                <p-button
                    size="small"
                    severity="secondary"
                    [outlined]="true"
                    label="Save message"
                    [disabled]="inspector.disabled()"
                    (onClick)="
                        inspector.message(
                            inspector.draftValue('sort', $any(data).sort),
                            text('name', $any(data).name),
                            text('arguments', $any(data).arguments),
                            inspector.draftValue('source', send?.lifelineId ?? ''),
                            num('send', send?.position ?? 0),
                            inspector.draftValue('target', receive?.lifelineId ?? ''),
                            num('receive', receive?.position ?? 0),
                            inspector.draftValue('reply', $any(data).replyTo ?? '')
                        )
                    "
                />
            </p-fieldset>
        } @else if (data?.kind === 'occurrence' || data?.kind === 'executionOccurrence') {
            <p-fieldset class="p-diagram-section" [legend]="inspector.semanticLabel()" [toggleable]="true">
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-position'">Position</label>
                    <p-inputnumber size="small" [inputId]="id + '-position'" [ngModel]="num('position', $any(data).position)" [useGrouping]="false" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setDraft('position', '' + $event)" />
                </div>
                <p-button size="small" severity="secondary" [outlined]="true" label="Save position" [disabled]="inspector.disabled()" (onClick)="inspector.occurrence(num('position', $any(data).position))" />
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-sequence-message-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-message' }
})
export class DiagramSequenceMessageUI extends DiagramSequenceSection {}

/**
 * The name, boundaries and nesting offset of an execution.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-execution-ui',
    exportAs: 'pDiagramSequenceExecutionUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputNumber, InputText, Select],
    template: `
        @let data = inspector.data();
        @if (data?.kind === 'execution') {
            <p-fieldset class="p-diagram-section" legend="Execution" [toggleable]="true">
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                    <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="text('name', $any(data).name)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('name', $any($event.target).value)" />
                </div>
                <div class="p-diagram-grid">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-start'">Starts at</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-start'"
                            [options]="inspector.occurrenceChoices()"
                            [ngModel]="inspector.draftValue('start', $any(data).startId)"
                            [disabled]="inspector.disabled()"
                            (onChange)="inspector.setDraft('start', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-finish'">Finishes at</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-finish'"
                            [options]="inspector.occurrenceChoices()"
                            [ngModel]="inspector.draftValue('finish', $any(data).finishId)"
                            [disabled]="inspector.disabled()"
                            (onChange)="inspector.setDraft('finish', $event.value)"
                        />
                    </div>
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-offset'">Nesting offset</label>
                    <p-inputnumber
                        size="small"
                        [inputId]="id + '-offset'"
                        [ngModel]="num('offset', $any(data).offset)"
                        [min]="0"
                        [max]="8"
                        [useGrouping]="false"
                        [maxFractionDigits]="0"
                        [disabled]="inspector.disabled()"
                        (ngModelChange)="inspector.setDraft('offset', '' + $event)"
                    />
                </div>
                <p-button
                    size="small"
                    severity="secondary"
                    [outlined]="true"
                    label="Save execution"
                    [disabled]="inspector.disabled()"
                    (onClick)="inspector.execution(text('name', $any(data).name), $any(data).lifelineId, inspector.draftValue('start', $any(data).startId), inspector.draftValue('finish', $any(data).finishId), num('offset', $any(data).offset))"
                />
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-sequence-execution-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-execution' }
})
export class DiagramSequenceExecutionUI extends DiagramSequenceSection {}

/**
 * The operator, coverage, position and loop bounds of a fragment, and the guard and height of its operands.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-fragment-ui',
    exportAs: 'pDiagramSequenceFragmentUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputNumber, InputText, MultiSelect, Select],
    template: `
        @let data = inspector.data();
        @if (data?.kind === 'fragment') {
            <p-fieldset class="p-diagram-section" legend="Fragment" [toggleable]="true">
                <div class="p-diagram-grid">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-operator'">Operator</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-operator'"
                            [options]="inspector.operatorChoices"
                            [ngModel]="inspector.draftValue('operator', $any(data).operator)"
                            [disabled]="inspector.disabled()"
                            (onChange)="inspector.setDraft('operator', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="text('name', $any(data).name)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('name', $any($event.target).value)" />
                    </div>
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-coverage'">Covered lifelines</label>
                    <p-multiselect
                        size="small"
                        appendTo="body"
                        optionLabel="label"
                        optionValue="value"
                        display="chip"
                        [inputId]="id + '-coverage'"
                        [options]="inspector.lifelineChoices()"
                        [ngModel]="coverage($any(data).covered)"
                        [disabled]="inspector.disabled()"
                        (onChange)="inspector.setDraft('coverage', ($event.value ?? []).join(','))"
                    />
                </div>
                <div class="p-diagram-grid">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-position'">Position</label>
                        <p-inputnumber size="small" [inputId]="id + '-position'" [ngModel]="num('position', $any(data).position)" [useGrouping]="false" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setDraft('position', '' + $event)" />
                    </div>
                    @if (inspector.draftValue('operator', $any(data).operator) === 'loop') {
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-min'">Loop minimum</label>
                            <p-inputnumber
                                size="small"
                                [inputId]="id + '-min'"
                                [ngModel]="num('min', $any(data).loop?.min ?? 0)"
                                [min]="0"
                                [useGrouping]="false"
                                [maxFractionDigits]="0"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.setDraft('min', '' + $event)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-max'">Loop maximum (* for unbounded)</label>
                            <input
                                pInputText
                                class="p-inputtext-sm"
                                [id]="id + '-max'"
                                [value]="text('max', $any(data).loop?.max === 'unbounded' || !$any(data).loop ? '*' : $any(data).loop.max)"
                                [disabled]="inspector.disabled()"
                                (input)="inspector.setDraft('max', $any($event.target).value)"
                            />
                        </div>
                    }
                </div>
                <p-button
                    size="small"
                    severity="secondary"
                    [outlined]="true"
                    label="Save fragment"
                    [disabled]="inspector.disabled()"
                    (onClick)="
                        inspector.fragment(
                            inspector.draftValue('operator', $any(data).operator),
                            text('name', $any(data).name),
                            inspector.draftValue('coverage', $any(data).covered.join(',')),
                            num('position', $any(data).position),
                            num('min', $any(data).loop?.min ?? 0),
                            text('max', $any(data).loop?.max === 'unbounded' || !$any(data).loop ? '*' : $any(data).loop.max)
                        )
                    "
                />
            </p-fieldset>
            <p-fieldset class="p-diagram-section" legend="Operands" [toggleable]="true">
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-operand'">Operand</label>
                    <p-select
                        size="small"
                        appendTo="body"
                        optionLabel="label"
                        optionValue="value"
                        [inputId]="id + '-operand'"
                        [options]="inspector.operandChoices()"
                        [ngModel]="inspector.activeOperand()"
                        (onChange)="inspector.operandId.set($event.value)"
                    />
                </div>
                <div class="p-diagram-actions">
                    <p-button size="small" severity="secondary" [outlined]="true" label="Move earlier" [disabled]="inspector.disabled()" (onClick)="inspector.reorder(inspector.activeOperand(), -1)" />
                    <p-button size="small" severity="secondary" [outlined]="true" label="Move later" [disabled]="inspector.disabled()" (onClick)="inspector.reorder(inspector.activeOperand(), 1)" />
                    <p-button size="small" severity="secondary" [outlined]="true" label="Add operand" [disabled]="inspector.disabled()" (onClick)="inspector.addOperand(newId($any(data)), '', 120)" />
                </div>
            </p-fieldset>
        } @else if (data?.kind === 'operand') {
            <p-fieldset class="p-diagram-section" legend="Operand" [toggleable]="true">
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-guard'">Guard</label>
                    <input pInputText class="p-inputtext-sm" [id]="id + '-guard'" [value]="text('guard', $any(data).guard)" [disabled]="inspector.disabled()" (input)="inspector.setDraft('guard', $any($event.target).value)" />
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-height'">Height</label>
                    <p-inputnumber
                        size="small"
                        [inputId]="id + '-height'"
                        [ngModel]="num('height', $any(data).height)"
                        [min]="72"
                        [useGrouping]="false"
                        [maxFractionDigits]="0"
                        [disabled]="inspector.disabled()"
                        (ngModelChange)="inspector.setDraft('height', '' + $event)"
                    />
                </div>
                <p-button size="small" severity="secondary" [outlined]="true" label="Save operand" [disabled]="inspector.disabled()" (onClick)="inspector.operand(text('guard', $any(data).guard), num('height', $any(data).height))" />
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-sequence-fragment-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-fragment' }
})
export class DiagramSequenceFragmentUI extends DiagramSequenceSection {
    protected newId(fragment: { operands: readonly string[] }): string {
        const id = this.inspector.entityId() ?? 'fragment';

        for (let n = fragment.operands.length + 1; ; n++) if (!fragment.operands.includes(`${id}-operand-${n}`)) return `${id}-operand-${n}`;
    }
}

/**
 * Moves a message, execution or fragment, with everything it owns, into another scope; and removes the selected record through its owner.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-transfer-ui',
    exportAs: 'pDiagramSequenceTransferUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputNumber, Select],
    template: `
        @let data = inspector.data();
        @if (data && data.kind !== 'page' && data.kind !== 'interaction' && data.kind !== 'participant' && data.kind !== 'lifeline') {
            <p-fieldset class="p-diagram-section" legend="Ownership" [toggleable]="true">
                @if (data.kind !== 'operand' && data.kind !== 'executionOccurrence') {
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-scope'">Scope</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                optionLabel="label"
                                optionValue="value"
                                [inputId]="id + '-scope'"
                                [options]="inspector.scopeChoices()"
                                [ngModel]="inspector.draftValue('scope', inspector.defaultScope())"
                                [disabled]="inspector.disabled()"
                                (onChange)="inspector.setDraft('scope', $event.value)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-delta'">Drawing offset</label>
                            <p-inputnumber size="small" [inputId]="id + '-delta'" [ngModel]="num('delta', 0)" [useGrouping]="false" [disabled]="inspector.disabled()" (ngModelChange)="inspector.setDraft('delta', '' + $event)" />
                        </div>
                    </div>
                    <p-button size="small" severity="secondary" [outlined]="true" label="Transfer" [disabled]="inspector.disabled()" (onClick)="inspector.transfer(inspector.draftValue('scope', inspector.defaultScope()), num('delta', 0))" />
                }
                @if (data.kind !== 'occurrence' && data.kind !== 'executionOccurrence') {
                    <p-button size="small" severity="danger" [outlined]="true" label="Remove" [disabled]="inspector.disabled()" (onClick)="inspector.remove()" />
                }
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-sequence-transfer-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-transfer' }
})
export class DiagramSequenceTransferUI extends DiagramSequenceSection {}

/**
 * The latest edit message and the number of completeness warnings.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-status-ui',
    exportAs: 'pDiagramSequenceStatusUI',
    standalone: true,
    template: `
        <div class="p-diagram-notation-feedback" role="status" aria-live="polite">{{ inspector.feedback() }}</div>
        <div class="p-diagram-notation-count">{{ inspector.warningCount() }} completeness warning{{ inspector.warningCount() === 1 ? '' : 's' }}</div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-sequence-status-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-status' }
})
export class DiagramSequenceStatusUI extends DiagramSequenceSection {}
