import { ChangeDetectionStrategy, Component, computed, forwardRef, inject, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';
import { DIAGRAM_ACTIVITY_INSPECTOR, DiagramActivityInspectorModel } from './ui-activity-inspector-model';

let nextId = 0;

/** The base of the Activity inspector sections: they edit the selection of the nearest `p-diagram-activity-inspector-ui`. */
abstract class ActivitySection extends DiagramUIPart {
    readonly inspector = inject(DIAGRAM_ACTIVITY_INSPECTOR);

    protected readonly id = `p-diagram-activity-${++nextId}`;

    /** Applies the text of a field; when the edit is refused the field shows the saved text again. */
    protected field(event: Event, apply: (value: string) => boolean, saved: string): void {
        const control = event.target as HTMLInputElement;

        if (!apply(control.value)) control.value = saved;
    }

    protected label(kind: string): string {
        return kind.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
    }
}

/**
 * The name and kind of the selected Activity node, its datatype and state when it is an object or a pin, and the conversion between control nodes.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-node-ui',
    exportAs: 'pDiagramActivityNodeUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select],
    template: `
        @if (inspector.node(); as node) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Node" [toggleable]="true">
                    <div class="p-diagram-field">
                        <span class="p-diagram-field-label">Kind</span>
                        <span>{{ label(node.kind) }} · {{ inspector.ownership(node) }}</span>
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="$any(node).name" [disabled]="inspector.disabled()" (change)="field($event, inspector.rename, $any(node).name)" />
                    </div>
                    @if (node.kind === 'object' || node.kind === 'pin') {
                        <div class="p-diagram-grid">
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-type'">Datatype</label>
                                <input
                                    #type
                                    pInputText
                                    class="p-inputtext-sm"
                                    [id]="id + '-type'"
                                    [value]="$any(node).datatype ?? ''"
                                    [disabled]="inspector.disabled()"
                                    (change)="field($event, objectText(type.value, state.value), $any(node).datatype ?? '')"
                                />
                            </div>
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-state'">State</label>
                                <input
                                    #state
                                    pInputText
                                    class="p-inputtext-sm"
                                    [id]="id + '-state'"
                                    [value]="$any(node).state ?? ''"
                                    [disabled]="inspector.disabled()"
                                    (change)="field($event, objectText(type.value, state.value), $any(node).state ?? '')"
                                />
                            </div>
                        </div>
                    }
                    @if (convertChoices().length) {
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-convert'">Convert to</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-convert'"
                                placeholder="Keep as is"
                                [options]="convertChoices()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="null"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="$event && inspector.convert($event)"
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
    host: { class: 'p-diagram-activity-node-ui', 'data-scope': 'diagramui', 'data-part': 'activity-node' }
})
export class DiagramActivityNodeUI extends ActivitySection {
    protected readonly convertChoices = computed(() => this.inspector.kindChoices.filter((c) => this.inspector.canConvert(c.value)));

    /** The setter of the datatype and state pair, as the callback of a field. */
    protected objectText(datatype: string, state: string): (value: string) => boolean {
        return () => this.inspector.objectText(datatype, state);
    }
}

/**
 * The details of the selected node that belong to its kind: the signal of a send action, the trigger of an accept action, the members and
 * orientation of a partition and the text of a note.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-node-profile-ui',
    exportAs: 'pDiagramActivityNodeProfileUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select, MultiSelect, Checkbox, Textarea],
    template: `
        @if (inspector.node(); as node) {
            @if (node.kind === 'sendSignal' || node.kind === 'acceptEvent' || node.kind === 'partition' || node.kind === 'note') {
                @for (round of [inspector.rollback()]; track round) {
                    <p-fieldset class="p-diagram-section" [legend]="label(node.kind) + ' details'" [toggleable]="true">
                        @switch (node.kind) {
                            @case ('sendSignal') {
                                <div class="p-diagram-grid">
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-signal'">Signal</label>
                                        <input
                                            #signal
                                            pInputText
                                            class="p-inputtext-sm"
                                            [id]="id + '-signal'"
                                            [value]="$any(node).signal"
                                            [disabled]="inspector.disabled()"
                                            (change)="field($event, signalDetails(signal.value, target.value), $any(node).signal)"
                                        />
                                    </div>
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-target'">Target</label>
                                        <input
                                            #target
                                            pInputText
                                            class="p-inputtext-sm"
                                            [id]="id + '-target'"
                                            [value]="$any(node).target"
                                            [disabled]="inspector.disabled()"
                                            (change)="field($event, signalDetails(signal.value, target.value), $any(node).target)"
                                        />
                                    </div>
                                </div>
                            }
                            @case ('acceptEvent') {
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-trigger'">Trigger</label>
                                    <p-select
                                        size="small"
                                        appendTo="body"
                                        [inputId]="id + '-trigger'"
                                        [options]="inspector.triggerChoices"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="$any(node).trigger.kind"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="inspector.eventDetails($event, inspector.triggerText(), inspector.relativeTime())"
                                    />
                                </div>
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-text'">{{ $any(node).trigger.kind === 'signal' ? 'Signal' : $any(node).trigger.kind === 'time' ? 'Time expression' : 'Change expression' }}</label>
                                    <input
                                        pInputText
                                        class="p-inputtext-sm"
                                        [id]="id + '-text'"
                                        [value]="inspector.triggerText()"
                                        [disabled]="inspector.disabled()"
                                        (change)="field($event, eventText($any(node).trigger.kind, relative.checked), inspector.triggerText())"
                                    />
                                </div>
                                @if ($any(node).trigger.kind === 'time') {
                                    <label class="p-diagram-field p-diagram-inline">
                                        <input #relative type="checkbox" [checked]="inspector.relativeTime()" [disabled]="inspector.disabled()" (change)="inspector.eventDetails('time', inspector.triggerText(), relative.checked)" />
                                        <span>Relative to the previous event</span>
                                    </label>
                                }
                            }
                            @case ('partition') {
                                <div class="p-diagram-field">
                                    <span class="p-diagram-field-label" id="{{ id }}-members-label">Members</span>
                                    <p-multiselect
                                        size="small"
                                        appendTo="body"
                                        display="chip"
                                        [ariaLabelledBy]="id + '-members-label'"
                                        [options]="memberChoices()"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="$any(node).members"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="partition($event.join(','), $any(node).parentPartitionId ?? '', $any(node).orientation, $any(node).isDimension)"
                                    />
                                </div>
                                <div class="p-diagram-grid">
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-orientation'">Orientation</label>
                                        <p-select
                                            size="small"
                                            appendTo="body"
                                            [inputId]="id + '-orientation'"
                                            [options]="inspector.orientationChoices"
                                            optionLabel="label"
                                            optionValue="value"
                                            [ngModel]="$any(node).orientation"
                                            [disabled]="inspector.disabled()"
                                            (ngModelChange)="partition($any(node).members.join(','), $any(node).parentPartitionId ?? '', $event, $any(node).isDimension)"
                                        />
                                    </div>
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-parent'">Parent partition</label>
                                        <p-select
                                            size="small"
                                            appendTo="body"
                                            [showClear]="true"
                                            placeholder="None"
                                            [inputId]="id + '-parent'"
                                            [options]="parentChoices()"
                                            optionLabel="label"
                                            optionValue="value"
                                            [ngModel]="$any(node).parentPartitionId ?? null"
                                            [disabled]="inspector.disabled()"
                                            (ngModelChange)="partition($any(node).members.join(','), $event ?? '', $any(node).orientation, $any(node).isDimension)"
                                        />
                                    </div>
                                </div>
                                <label class="p-diagram-field p-diagram-inline">
                                    <p-checkbox
                                        [binary]="true"
                                        [inputId]="id + '-dimension'"
                                        [ngModel]="$any(node).isDimension"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="partition($any(node).members.join(','), $any(node).parentPartitionId ?? '', $any(node).orientation, $event)"
                                    />
                                    <span>Dimension partition</span>
                                </label>
                            }
                            @case ('note') {
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-note'">Text</label>
                                    <textarea pTextarea class="p-inputtext-sm" rows="3" [id]="id + '-note'" [value]="$any(node).text" [disabled]="inspector.disabled()" (change)="field($event, inspector.noteText, $any(node).text)"></textarea>
                                </div>
                            }
                        }
                    </p-fieldset>
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-activity-node-profile-ui', 'data-scope': 'diagramui', 'data-part': 'activity-node-profile' }
})
export class DiagramActivityNodeProfileUI extends ActivitySection {
    protected readonly memberChoices = computed(() => {
        const self = this.inspector.entityId();
        const graph = this.inspector.graph();

        return [
            ...[...graph.nodes.values()].filter((n) => n.record.id !== self && n.data.kind !== 'pin').map((n) => ({ label: this.inspector.nodeLabel(n.record.id), value: n.record.id })),
            ...[...graph.relations.values()].map((r) => ({ label: `${r.record.id} (${r.data.kind})`, value: r.record.id }))
        ];
    });

    protected readonly parentChoices = computed(() =>
        [...this.inspector.graph().nodes.values()].filter((n) => n.data.kind === 'partition' && n.record.id !== this.inspector.entityId()).map((n) => ({ label: this.inspector.nodeLabel(n.record.id), value: n.record.id }))
    );

    protected signalDetails(signal: string, target: string): (value: string) => boolean {
        return () => this.inspector.signalDetails(signal, target);
    }

    protected eventText(kind: string, relative: boolean): (value: string) => boolean {
        return (text) => this.inspector.eventDetails(kind, text, relative);
    }

    protected partition(members: string, parent: string, orientation: string, isDimension: boolean): void {
        this.inspector.partitionDetails(members, parent, orientation, isDimension);
    }
}

/**
 * The ordered pins of the selected action-like node, with Add, Reorder and Remove; for a selected pin its direction, connection tag and capacity.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-pins-ui',
    exportAs: 'pDiagramActivityPinsUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputText, Select],
    template: `
        @if (inspector.pins(); as pins) {
            @if (inspector.node(); as node) {
                @if (node.kind === 'action' || node.kind === 'sendSignal' || node.kind === 'structured') {
                    <p-fieldset class="p-diagram-section" legend="Pins" [toggleable]="true">
                        @for (pin of pins; track pin.id; let i = $index) {
                            <div class="p-diagram-activity-pin">
                                <span class="p-diagram-activity-pin-name">{{ pin.data?.direction }} · {{ pin.data?.name || pin.id }}</span>
                                <p-button
                                    icon="pi pi-arrow-up"
                                    severity="secondary"
                                    size="small"
                                    [text]="true"
                                    [rounded]="true"
                                    [ariaLabel]="'Move ' + (pin.data?.name || pin.id) + ' earlier'"
                                    [disabled]="inspector.disabled() || i === 0"
                                    (onClick)="inspector.move(i, -1)"
                                />
                                <p-button
                                    icon="pi pi-arrow-down"
                                    severity="secondary"
                                    size="small"
                                    [text]="true"
                                    [rounded]="true"
                                    [ariaLabel]="'Move ' + (pin.data?.name || pin.id) + ' later'"
                                    [disabled]="inspector.disabled() || i === pins.length - 1"
                                    (onClick)="inspector.move(i, 1)"
                                />
                                <p-button
                                    icon="pi pi-trash"
                                    severity="secondary"
                                    size="small"
                                    [text]="true"
                                    [rounded]="true"
                                    [ariaLabel]="'Remove ' + (pin.data?.name || pin.id)"
                                    [disabled]="inspector.disabled()"
                                    (onClick)="inspector.removePin(pin.id)"
                                />
                            </div>
                        } @empty {
                            <span class="p-diagram-field-label">No pins.</span>
                        }
                        <div class="p-diagram-activity-actions">
                            <p-button label="Add input pin" severity="secondary" size="small" [outlined]="true" [disabled]="inspector.disabled()" (onClick)="inspector.addPin('input')" />
                            @if (node.kind !== 'sendSignal') {
                                <p-button label="Add output pin" severity="secondary" size="small" [outlined]="true" [disabled]="inspector.disabled()" (onClick)="inspector.addPin('output')" />
                            }
                        </div>
                    </p-fieldset>
                } @else if (node.kind === 'pin') {
                    @for (round of [inspector.rollback()]; track round) {
                        <p-fieldset class="p-diagram-section" legend="Pin" [toggleable]="true">
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-direction'">Direction</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-direction'"
                                    [options]="inspector.directionChoices"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="$any(node).direction"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.pinPolicy($event, tag.value, capacity.value)"
                                />
                            </div>
                            <div class="p-diagram-grid">
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-tag'">Connection tag</label>
                                    <input
                                        #tag
                                        pInputText
                                        class="p-inputtext-sm"
                                        [id]="id + '-tag'"
                                        [value]="$any(node).connectionType ?? ''"
                                        [disabled]="inspector.disabled()"
                                        (change)="field($event, policy($any(node).direction, tag.value, capacity.value), $any(node).connectionType ?? '')"
                                    />
                                </div>
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-capacity'">Capacity</label>
                                    <input
                                        #capacity
                                        pInputText
                                        class="p-inputtext-sm"
                                        inputmode="numeric"
                                        [id]="id + '-capacity'"
                                        [value]="$any(node).capacity ?? ''"
                                        [disabled]="inspector.disabled()"
                                        (change)="field($event, policy($any(node).direction, tag.value, capacity.value), '' + ($any(node).capacity ?? ''))"
                                    />
                                </div>
                            </div>
                        </p-fieldset>
                    }
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-activity-pins-ui', 'data-scope': 'diagramui', 'data-part': 'activity-pins' }
})
export class DiagramActivityPinsUI extends ActivitySection {
    protected policy(direction: string, tag: string, capacity: string): (value: string) => boolean {
        return () => this.inspector.pinPolicy(direction, tag, capacity);
    }
}

/**
 * Where the selected node sits: its Activity and scope, and a control to move it to another scope together with what it owns.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-scope-ui',
    exportAs: 'pDiagramActivityScopeUI',
    standalone: true,
    imports: [FormsModule, Fieldset, Select],
    template: `
        @if (inspector.node(); as node) {
            @if (node.kind !== 'pin') {
                @for (round of [inspector.rollback()]; track round) {
                    <p-fieldset class="p-diagram-section" legend="Scope" [toggleable]="true">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-scope'">Owning scope</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-scope'"
                                [options]="inspector.scopeOptionChoices()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="node.scopeId"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.moveScope($event)"
                            />
                        </div>
                    </p-fieldset>
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-activity-scope-ui', 'data-scope': 'diagramui', 'data-part': 'activity-scope' }
})
export class DiagramActivityScopeUI extends ActivitySection {}

/**
 * The form of the selected flow, exception handler or annotation: kind, name and guard, the ends it connects and the handler's exception
 * types.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-connections-ui',
    exportAs: 'pDiagramActivityConnectionsUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputText, Select, Checkbox],
    template: `
        @if (inspector.flow(); as flow) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Flow" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-kind'">Kind</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [inputId]="id + '-kind'"
                            [options]="inspector.flowChoices"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="kindDraft() ?? flow.kind"
                            (ngModelChange)="kindDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-name'">Name</label>
                            <input #name pInputText class="p-inputtext-sm" [id]="id + '-name'" [value]="flow.name ?? ''" [disabled]="inspector.disabled()" />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-guard'">Guard</label>
                            <input #guard pInputText class="p-inputtext-sm" [id]="id + '-guard'" [value]="flow.guard ?? ''" [disabled]="inspector.disabled()" />
                        </div>
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-source'">From</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [filter]="true"
                            [inputId]="id + '-source'"
                            [options]="inspector.flowBindingChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="sourceDraft() ?? inspector.binding('source')"
                            (ngModelChange)="sourceDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-target'">To</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [filter]="true"
                            [inputId]="id + '-target'"
                            [options]="inspector.flowBindingChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="targetDraft() ?? inspector.binding('target')"
                            (ngModelChange)="targetDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <label class="p-diagram-field p-diagram-inline">
                        <p-checkbox [binary]="true" [inputId]="id + '-supplemental'" [ngModel]="supplementalDraft() ?? !!flow.decisionInput" (ngModelChange)="supplementalDraft.set($event)" [disabled]="inspector.disabled()" />
                        <span>Supplemental decision input</span>
                    </label>
                    <div class="p-diagram-activity-actions">
                        <p-button label="Apply flow" size="small" [disabled]="inspector.disabled()" (onClick)="applyFlow(flow.kind, name.value, guard.value, !!flow.decisionInput)" />
                    </div>
                </p-fieldset>
            }
        } @else if (inspector.handler(); as handler) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Exception handler" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-protected'">Protected node</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [filter]="true"
                            [inputId]="id + '-protected'"
                            [options]="inspector.nodeOptionChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="protectedDraft() ?? handler.protectedNodeId"
                            (ngModelChange)="protectedDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-body'">Handler body</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [filter]="true"
                            [inputId]="id + '-body'"
                            [options]="inspector.nodeOptionChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="bodyDraft() ?? handler.handlerBodyId"
                            (ngModelChange)="bodyDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-input'">Exception input pin</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [filter]="true"
                            [inputId]="id + '-input'"
                            [options]="inspector.pinChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="inputDraft() ?? handler.exceptionInputId"
                            (ngModelChange)="inputDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-grid">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-types'">Exception types</label>
                            <input #types pInputText class="p-inputtext-sm" [id]="id + '-types'" [value]="handler.exceptionTypes.join(', ')" [disabled]="inspector.disabled()" />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-handler-name'">Name</label>
                            <input #hname pInputText class="p-inputtext-sm" [id]="id + '-handler-name'" [value]="handler.name ?? ''" [disabled]="inspector.disabled()" />
                        </div>
                    </div>
                    <div class="p-diagram-activity-actions">
                        <p-button label="Apply handler" size="small" [disabled]="inspector.disabled()" (onClick)="applyHandler(handler.protectedNodeId, handler.handlerBodyId, handler.exceptionInputId, types.value, hname.value)" />
                    </div>
                </p-fieldset>
            }
        } @else if (inspector.annotation(); as annotation) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Annotation" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-note'">Note</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [inputId]="id + '-note'"
                            [options]="inspector.noteOptionChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="noteDraft() ?? noteEnd()"
                            (ngModelChange)="noteDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-annotated'">Annotated node</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            [filter]="true"
                            [inputId]="id + '-annotated'"
                            [options]="inspector.nodeOptionChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="annotatedDraft() ?? annotatedEnd()"
                            (ngModelChange)="annotatedDraft.set($event)"
                            [disabled]="inspector.disabled()"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-annotation-name'">Name</label>
                        <input #aname pInputText class="p-inputtext-sm" [id]="id + '-annotation-name'" [value]="annotation.name ?? ''" [disabled]="inspector.disabled()" />
                    </div>
                    <div class="p-diagram-activity-actions">
                        <p-button label="Apply annotation" size="small" [disabled]="inspector.disabled()" (onClick)="applyAnnotation(aname.value)" />
                    </div>
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-activity-connections-ui', 'data-scope': 'diagramui', 'data-part': 'activity-connections' }
})
export class DiagramActivityConnectionsUI extends ActivitySection {
    protected readonly kindDraft = signal<string | undefined>(undefined);
    protected readonly sourceDraft = signal<string | undefined>(undefined);
    protected readonly targetDraft = signal<string | undefined>(undefined);
    protected readonly supplementalDraft = signal<boolean | undefined>(undefined);
    protected readonly protectedDraft = signal<string | undefined>(undefined);
    protected readonly bodyDraft = signal<string | undefined>(undefined);
    protected readonly inputDraft = signal<string | undefined>(undefined);
    protected readonly noteDraft = signal<string | undefined>(undefined);
    protected readonly annotatedDraft = signal<string | undefined>(undefined);

    protected noteEnd(): string {
        return this.inspector.binding('source');
    }

    protected annotatedEnd(): string {
        return this.inspector.binding('target');
    }

    private clearDrafts(): void {
        for (const draft of [this.kindDraft, this.sourceDraft, this.targetDraft, this.supplementalDraft, this.protectedDraft, this.bodyDraft, this.inputDraft, this.noteDraft, this.annotatedDraft]) (draft as { set(v: unknown): void }).set(undefined);
    }

    protected applyFlow(kind: string, name: string, guard: string, supplemental: boolean): void {
        this.inspector.applyFlow(this.kindDraft() ?? kind, name, guard, this.supplementalDraft() ?? supplemental, this.sourceDraft() ?? this.inspector.binding('source'), this.targetDraft() ?? this.inspector.binding('target'));
        this.clearDrafts();
    }

    protected applyHandler(protectedId: string, body: string, input: string, types: string, name: string): void {
        this.inspector.handlerDetails(this.protectedDraft() ?? protectedId, this.bodyDraft() ?? body, this.inputDraft() ?? input, types, name);
        this.clearDrafts();
    }

    protected applyAnnotation(name: string): void {
        this.inspector.annotationDetails(this.noteDraft() ?? this.noteEnd(), this.annotatedDraft() ?? this.annotatedEnd(), name);
        this.clearDrafts();
    }
}

/**
 * The status of the Activity authoring: the message of the last edit and the count of completeness warnings.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-status-ui',
    exportAs: 'pDiagramActivityStatusUI',
    standalone: true,
    template: `
        <div class="p-diagram-activity-status" role="status">
            <span>{{ inspector.feedback() }}</span>
            <span>{{ inspector.warningCount() }} completeness warning{{ inspector.warningCount() === 1 ? '' : 's' }}</span>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-activity-status-ui', 'data-scope': 'diagramui', 'data-part': 'activity-status' }
})
export class DiagramActivityStatusUI extends ActivitySection {}

/**
 * The complete Activity inspector: an editable form for the selected node, flow, handler or annotation, built from independently placeable
 * sections. Bind `entityId` to the first selected record, and keep it inside `p-diagram-activity-root`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-inspector-ui',
    exportAs: 'pDiagramActivityInspectorUI',
    standalone: true,
    imports: [DiagramActivityNodeUI, DiagramActivityNodeProfileUI, DiagramActivityPinsUI, DiagramActivityScopeUI, DiagramActivityConnectionsUI, DiagramActivityStatusUI],
    template: `
        @if (data()) {
            <p-diagram-activity-node-ui />
            <p-diagram-activity-node-profile-ui />
            <p-diagram-activity-pins-ui />
            <p-diagram-activity-scope-ui />
            <p-diagram-activity-connections-ui />
        } @else {
            <p class="p-diagram-activity-empty">Select an Activity node or flow.</p>
        }
        <p-diagram-activity-status-ui />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_ACTIVITY_INSPECTOR, useExisting: forwardRef(() => DiagramActivityInspectorUI) }],
    host: { class: 'p-diagram-activity-inspector-ui', 'data-scope': 'diagramui', 'data-part': 'activity-inspector' }
})
export class DiagramActivityInspectorUI extends DiagramActivityInspectorModel {}
