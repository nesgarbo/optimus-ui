import { ChangeDetectionStrategy, Component, computed, forwardRef, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { BPMN_EVENT_TRIGGERS } from '../core/bpmn-model';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';
import { DIAGRAM_BPMN_INSPECTOR, DiagramBpmnInspectorModel } from './ui-bpmn-inspector-model';

let nextId = 0;

const label = (kind: string): string => kind.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

/** The base of the BPMN inspector sections: they edit the selection of the nearest `p-diagram-bpmn-inspector-ui` (or inspector host). */
abstract class BpmnSection extends DiagramUIPart {
    readonly inspector = inject(DIAGRAM_BPMN_INSPECTOR);

    protected readonly id = `p-diagram-bpmn-${++nextId}`;

    protected label = label;

    protected value(event: Event): string {
        return (event.target as HTMLInputElement).value;
    }

    /** The saved nodes of an event kind in a short sentence. */
    protected readonly triggerOptions = computed(() => {
        const n = this.inspector.node();

        if (n?.kind !== 'event') return [];

        return BPMN_EVENT_TRIGGERS[n.position].map((value) => ({ label: label(value), value }));
    });
}

/**
 * What kind of BPMN record is selected, and its profile: the event position and trigger, the task, subprocess or gateway type and the data kind.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-classification-ui',
    exportAs: 'pDiagramBpmnClassificationUI',
    standalone: true,
    imports: [FormsModule, Fieldset, Select],
    template: `
        @if (inspector.node(); as node) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Profile" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-kind'">Element</label>
                        @if (kindChoices().length) {
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-kind'"
                                [options]="kindChoices()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="node.kind"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.kindChange($event)"
                            />
                        } @else {
                            <span>{{ label(node.kind) }}</span>
                        }
                    </div>
                    @switch (node.kind) {
                        @case ('event') {
                            <div class="p-diagram-grid">
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-position'">Position</label>
                                    <p-select
                                        size="small"
                                        appendTo="body"
                                        [inputId]="id + '-position'"
                                        [options]="inspector.options(inspector.positions)"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="node.position"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="inspector.eventPosition($event)"
                                    />
                                </div>
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-trigger'">Trigger</label>
                                    <p-select
                                        size="small"
                                        appendTo="body"
                                        [inputId]="id + '-trigger'"
                                        [options]="triggerOptions()"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="node.trigger"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="inspector.eventTrigger($event)"
                                    />
                                </div>
                            </div>
                        }
                        @case ('boundary') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-boundary'">Trigger</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-boundary'"
                                    [options]="inspector.options(inspector.boundaryTriggers)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.trigger"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.boundaryTrigger($event)"
                                />
                            </div>
                        }
                        @case ('task') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-task'">Task profile</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-task'"
                                    [options]="inspector.options(inspector.tasks)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.task"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.taskChange($event)"
                                />
                            </div>
                        }
                        @case ('subprocess') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-sub'">Subprocess type</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-sub'"
                                    [options]="inspector.options(inspector.subprocesses)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.subprocess"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.subprocessChange($event)"
                                />
                            </div>
                        }
                        @case ('gateway') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-gateway'">Gateway type</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-gateway'"
                                    [options]="inspector.options(inspector.gateways)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.gateway"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.gatewayChange($event)"
                                />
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
    host: { class: 'p-diagram-bpmn-classification-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-classification' }
})
export class DiagramBpmnClassificationUI extends BpmnSection {
    protected readonly kindChoices = computed(() => {
        const n = this.inspector.node();

        return n && (this.inspector.kinds as readonly string[]).includes(n.kind) ? this.inspector.options(this.inspector.kinds) : [];
    });
}

/**
 * The event details: interruption, the side of a boundary, composite definitions, the Link pair and the compensation target.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-events-ui',
    exportAs: 'pDiagramBpmnEventsUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Checkbox, Fieldset, InputText, Select],
    template: `
        @if (inspector.node(); as node) {
            @if (node.kind === 'event' || node.kind === 'boundary') {
                @for (round of [inspector.rollback()]; track round) {
                    <p-fieldset class="p-diagram-section" legend="Event" [toggleable]="true">
                        @if ((node.kind === 'boundary' || (node.kind === 'event' && node.position === 'start' && node.interrupting !== undefined)) && node.trigger !== 'error' && node.trigger !== 'cancel' && node.trigger !== 'compensation') {
                            <div class="p-diagram-field p-diagram-field-inline">
                                <p-checkbox [inputId]="id + '-interrupting'" [binary]="true" [ngModel]="inspector.interrupting()" [disabled]="inspector.disabled()" (ngModelChange)="inspector.toggleInterrupting()" />
                                <label [attr.for]="id + '-interrupting'">Interrupting</label>
                            </div>
                        }
                        @if (node.kind === 'boundary') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-side'">Side</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-side'"
                                    [options]="inspector.options(inspector.sides)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="inspector.sideChoice()"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.sideChoice.set($event); inspector.placeBoundary($event)"
                                />
                            </div>
                        }
                        @if (node.trigger === 'multiple' || node.trigger === 'parallelMultiple') {
                            <div class="p-diagram-field">
                                <span class="p-diagram-field-label">Constituents</span>
                                @for (def of node.definitions ?? []; track def.id) {
                                    <div class="p-diagram-row">
                                        <span class="p-diagram-field-label">{{ label(def.kind) }}</span>
                                        <input
                                            pInputText
                                            class="p-inputtext-sm"
                                            [attr.aria-label]="label(def.kind) + (def.kind === 'timer' || def.kind === 'conditional' ? ' expression' : ' reference')"
                                            [value]="$any(def).reference ?? $any(def).expression ?? ''"
                                            [disabled]="inspector.disabled()"
                                            (change)="inspector.definitionDetail(def.id, value($event))"
                                        />
                                        <p-button icon="pi pi-times" size="small" severity="secondary" [text]="true" [attr.aria-label]="'Remove ' + def.kind" [disabled]="inspector.disabled()" (onClick)="inspector.removeDefinition(def.id)" />
                                    </div>
                                }
                                <div class="p-diagram-row">
                                    <p-select
                                        size="small"
                                        appendTo="body"
                                        ariaLabel="Constituent kind"
                                        [options]="inspector.definitionKindChoices"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="inspector.newDefinitionKind()"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="inspector.newDefinitionKind.set($event)"
                                    />
                                    <p-button label="Add" size="small" severity="secondary" [outlined]="true" [disabled]="inspector.disabled()" (onClick)="inspector.addDefinition(inspector.newDefinitionKind())" />
                                    <p-button label="Clear" size="small" severity="secondary" [text]="true" [disabled]="inspector.disabled() || !node.definitions?.length" (onClick)="inspector.clearDefinitions()" />
                                </div>
                            </div>
                        }
                        @if (node.kind === 'event' && node.trigger === 'link') {
                            <div class="p-diagram-grid">
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-link'">Link name</label>
                                    <input
                                        #linkName
                                        pInputText
                                        class="p-inputtext-sm"
                                        [id]="id + '-link'"
                                        [value]="node.link?.name ?? ''"
                                        [disabled]="inspector.disabled()"
                                        (change)="inspector.linkProperties(linkName.value, node.link?.targetId ?? '')"
                                    />
                                </div>
                                @if (node.position === 'intermediateThrow') {
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-link-target'">Target catch</label>
                                        <p-select
                                            size="small"
                                            appendTo="body"
                                            [inputId]="id + '-link-target'"
                                            placeholder="No target"
                                            [showClear]="true"
                                            [options]="inspector.linkCatchChoices()"
                                            optionLabel="label"
                                            optionValue="value"
                                            [ngModel]="node.link?.targetId ?? null"
                                            [disabled]="inspector.disabled()"
                                            (ngModelChange)="inspector.linkProperties(node.link?.name ?? linkName.value, $event ?? '')"
                                        />
                                    </div>
                                }
                            </div>
                            @if (node.link) {
                                <p-button label="Clear link" size="small" severity="secondary" [text]="true" [disabled]="inspector.disabled()" (onClick)="inspector.clearLink()" />
                            }
                        }
                        @if (node.kind === 'event' && node.trigger === 'compensation' && (node.position === 'intermediateThrow' || node.position === 'end')) {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-comp'">Compensate activity</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-comp'"
                                    placeholder="Visible scope"
                                    [showClear]="true"
                                    [options]="inspector.activityChoices()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.compensation?.activityId ?? null"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.compensationTarget($event ?? '', node.compensation?.waitForCompletion !== false)"
                                />
                            </div>
                            <div class="p-diagram-field p-diagram-field-inline">
                                <p-checkbox
                                    [inputId]="id + '-wait'"
                                    [binary]="true"
                                    [ngModel]="node.compensation?.waitForCompletion !== false"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.compensationTarget(node.compensation?.activityId ?? '', $event)"
                                />
                                <label [attr.for]="id + '-wait'">Wait for completion</label>
                            </div>
                        }
                        @if (node.kind === 'boundary' && node.trigger === 'compensation') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-handler'">Compensation handler</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-handler'"
                                    placeholder="Associate a handler"
                                    [options]="inspector.handlerChoices()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="null"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="$event && inspector.associateHandler($event)"
                                />
                            </div>
                        }
                    </p-fieldset>
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-events-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-events' }
})
export class DiagramBpmnEventsUI extends BpmnSection {}

/**
 * The activity details: the script or rule of a task, the collapse of a subprocess, loops, the called process, ad-hoc work and compensation.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-activity-ui',
    exportAs: 'pDiagramBpmnActivityUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Checkbox, Fieldset, InputText, Select, Textarea],
    template: `
        @if (inspector.node(); as node) {
            @if (node.kind === 'task' || node.kind === 'call' || node.kind === 'subprocess') {
                @for (round of [inspector.rollback()]; track round) {
                    <p-fieldset class="p-diagram-section" legend="Activity" [toggleable]="true">
                        @if (node.kind === 'task' && node.task === 'script') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-script'">Script</label>
                                <textarea
                                    #script
                                    pTextarea
                                    class="p-inputtext-sm"
                                    rows="3"
                                    [id]="id + '-script'"
                                    [value]="node.script ?? ''"
                                    [disabled]="inspector.disabled()"
                                    (change)="inspector.scriptProperties(script.value, format.value)"
                                ></textarea>
                            </div>
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-format'">Script format</label>
                                <input #format pInputText class="p-inputtext-sm" [id]="id + '-format'" [value]="node.scriptFormat ?? ''" [disabled]="inspector.disabled()" (change)="inspector.scriptProperties(script.value, format.value)" />
                            </div>
                        }
                        @if (node.kind === 'task' && node.task === 'businessRule') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-rule'">Implementation</label>
                                <input
                                    #rule
                                    pInputText
                                    class="p-inputtext-sm"
                                    [id]="id + '-rule'"
                                    placeholder="##unspecified"
                                    [value]="node.implementation ?? ''"
                                    [disabled]="inspector.disabled()"
                                    (change)="inspector.ruleImplementation(rule.value)"
                                />
                            </div>
                        }
                        @if (node.kind === 'call') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-call'">Called process</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-call'"
                                    placeholder="No target"
                                    [options]="callable()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.calledElement?.processId ?? null"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.callTarget($event ?? '')"
                                />
                            </div>
                            @if (node.calledElement) {
                                <p-button label="Clear target" size="small" severity="secondary" [text]="true" [disabled]="inspector.disabled()" (onClick)="inspector.callTarget('')" />
                            }
                        }
                        @if (node.kind === 'subprocess') {
                            <div class="p-diagram-field p-diagram-field-inline">
                                <p-checkbox [inputId]="id + '-collapsed'" [binary]="true" [ngModel]="node.collapsed" [disabled]="inspector.disabled()" (ngModelChange)="inspector.collapse()" />
                                <label [attr.for]="id + '-collapsed'">Collapsed</label>
                            </div>
                        }
                        @if (node.kind !== 'subprocess' || node.subprocess !== 'event') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-loop'">Loop</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-loop'"
                                    [options]="inspector.options(inspector.loopModes)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="inspector.selectedLoop()"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.loopMode($event)"
                                />
                            </div>
                            @if (node.loop?.kind === 'standard') {
                                <div class="p-diagram-grid">
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-condition'">Loop condition</label>
                                        <input
                                            #cond
                                            pInputText
                                            class="p-inputtext-sm"
                                            [id]="id + '-condition'"
                                            [value]="node.loop?.condition ?? ''"
                                            [disabled]="inspector.disabled()"
                                            (change)="inspector.standardLoop(cond.value, max.value, node.loop?.testBefore === true)"
                                        />
                                    </div>
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-max'">Maximum</label>
                                        <input
                                            #max
                                            pInputText
                                            class="p-inputtext-sm"
                                            inputmode="numeric"
                                            [id]="id + '-max'"
                                            [value]="node.loop?.maximum ?? ''"
                                            [disabled]="inspector.disabled()"
                                            (change)="inspector.standardLoop(cond.value, max.value, node.loop?.testBefore === true)"
                                        />
                                    </div>
                                </div>
                                <div class="p-diagram-field p-diagram-field-inline">
                                    <p-checkbox [inputId]="id + '-test'" [binary]="true" [ngModel]="node.loop?.testBefore === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.standardLoop(cond.value, max.value, $event)" />
                                    <label [attr.for]="id + '-test'">Test before</label>
                                </div>
                            }
                            @if (node.loop?.kind === 'multiInstance') {
                                <div class="p-diagram-grid">
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-card'">Cardinality</label>
                                        <input #card pInputText class="p-inputtext-sm" [id]="id + '-card'" [value]="node.loop?.cardinality ?? ''" [disabled]="inspector.disabled()" (change)="inspector.multiLoop(card.value, done.value)" />
                                    </div>
                                    <div class="p-diagram-field">
                                        <label class="p-diagram-field-label" [attr.for]="id + '-done'">Completion condition</label>
                                        <input #done pInputText class="p-inputtext-sm" [id]="id + '-done'" [value]="node.loop?.completionCondition ?? ''" [disabled]="inspector.disabled()" (change)="inspector.multiLoop(card.value, done.value)" />
                                    </div>
                                </div>
                            }
                        }
                        @if (node.kind === 'subprocess' && node.subprocess === 'adHoc') {
                            <div class="p-diagram-grid">
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-order'">Ordering</label>
                                    <p-select
                                        size="small"
                                        appendTo="body"
                                        [inputId]="id + '-order'"
                                        [options]="inspector.orderingChoices"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="node.adHoc?.ordering ?? 'parallel'"
                                        [disabled]="inspector.disabled()"
                                        (ngModelChange)="inspector.adHocOrdering($event)"
                                    />
                                </div>
                                <div class="p-diagram-field">
                                    <label class="p-diagram-field-label" [attr.for]="id + '-adhoc'">Completion condition</label>
                                    <input #adhoc pInputText class="p-inputtext-sm" [id]="id + '-adhoc'" [value]="node.adHoc?.completionCondition ?? ''" [disabled]="inspector.disabled()" (change)="inspector.adHocCompletion(adhoc.value)" />
                                </div>
                            </div>
                            @if (inspector.cancelRemainingEnabled()) {
                                <div class="p-diagram-field p-diagram-field-inline">
                                    <p-checkbox [inputId]="id + '-cancel'" [binary]="true" [ngModel]="node.adHoc?.cancelRemainingInstances !== false" [disabled]="inspector.disabled()" (ngModelChange)="inspector.adHocCancel()" />
                                    <label [attr.for]="id + '-cancel'">Cancel remaining instances</label>
                                </div>
                            }
                        }
                        @if (inspector.compensationEnabled()) {
                            <div class="p-diagram-field p-diagram-field-inline">
                                <p-checkbox [inputId]="id + '-forcomp'" [binary]="true" [ngModel]="node.isForCompensation === true" [disabled]="inspector.disabled()" (ngModelChange)="inspector.compensationActivity()" />
                                <label [attr.for]="id + '-forcomp'">Compensation handler</label>
                            </div>
                        }
                    </p-fieldset>
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-activity-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-activity' }
})
export class DiagramBpmnActivityUI extends BpmnSection {
    protected readonly callable = computed(() => this.inspector.callableChoices());
}

/**
 * The routing details of a gateway or an activity: activation condition, instantiation, event choice mode and the default flow.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-routing-ui',
    exportAs: 'pDiagramBpmnRoutingUI',
    standalone: true,
    imports: [FormsModule, Checkbox, Fieldset, InputText, Select],
    template: `
        @if (inspector.node(); as node) {
            @if (node.kind === 'gateway' || node.kind === 'task' || node.kind === 'call' || node.kind === 'subprocess') {
                @for (round of [inspector.rollback()]; track round) {
                    <p-fieldset class="p-diagram-section" legend="Routing" [toggleable]="true">
                        @if (node.kind === 'gateway' && node.gateway === 'complex') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-activation'">Activation condition</label>
                                <input #act pInputText class="p-inputtext-sm" [id]="id + '-activation'" [value]="node.activationCondition ?? ''" [disabled]="inspector.disabled()" (change)="inspector.gatewayActivation(act.value)" />
                            </div>
                        }
                        @if (node.kind === 'gateway' && node.gateway === 'eventBased') {
                            <div class="p-diagram-field p-diagram-field-inline">
                                <p-checkbox [inputId]="id + '-instantiate'" [binary]="true" [ngModel]="node.instantiate === true" [disabled]="inspector.disabled() || !inspector.instantiateEnabled()" (ngModelChange)="inspector.gatewayInstantiate()" />
                                <label [attr.for]="id + '-instantiate'">Instantiate</label>
                            </div>
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-mode'">Event gateway mode</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-mode'"
                                    [options]="inspector.gatewayModeChoices"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.eventGatewayType ?? 'exclusive'"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.eventGatewayMode($event)"
                                />
                            </div>
                        }
                        @if (node.kind !== 'gateway' || node.gateway !== 'eventBased') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-default'">Default flow</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-default'"
                                    placeholder="No default"
                                    [showClear]="true"
                                    [options]="inspector.outgoingChoices()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.defaultFlowId ?? null"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.setDefault($event ?? '')"
                                />
                            </div>
                        }
                    </p-fieldset>
                }
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-routing-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-routing' }
})
export class DiagramBpmnRoutingUI extends BpmnSection {}

/**
 * The details of the selected flow: the condition of a sequence flow, the direction of an association, the envelope of a message flow and the IO of a data association.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-connections-ui',
    exportAs: 'pDiagramBpmnConnectionsUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select],
    template: `
        @if (inspector.flow(); as flow) {
            @for (round of [inspector.rollback()]; track round) {
                <p-fieldset class="p-diagram-section" legend="Flow" [toggleable]="true">
                    <div class="p-diagram-field">
                        <span class="p-diagram-field-label">Kind</span>
                        <span>{{ label(flow.kind) }} flow</span>
                    </div>
                    @switch (flow.kind) {
                        @case ('sequence') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-cond'">Condition</label>
                                <input #cond pInputText class="p-inputtext-sm" [id]="id + '-cond'" [value]="flow.condition ?? ''" [disabled]="inspector.disabled()" (change)="inspector.conditionChange(cond.value)" />
                            </div>
                        }
                        @case ('association') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-direction'">Direction</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-direction'"
                                    [options]="inspector.options(inspector.directions)"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="flow.direction"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.directionChange($event)"
                                />
                            </div>
                        }
                        @case ('message') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-envelope'">Message display</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-envelope'"
                                    [options]="inspector.envelopeChoices"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="flow.messageVisibleKind ?? ''"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.messageDisplay($event || undefined)"
                                />
                            </div>
                        }
                        @case ('dataAssociation') {
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-io'">Local IO</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-io'"
                                    [options]="inspector.associationIOChoices()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="flow.ioId"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.associationIO($event)"
                                />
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
    host: { class: 'p-diagram-bpmn-connections-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-connections' }
})
export class DiagramBpmnConnectionsUI extends BpmnSection {}

/**
 * Data: the binding of a data reference, process input and output, the local IO of an activity or event, and the page catalogs. The page
 * catalogs stay editable without a selection.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-data-definitions-ui',
    exportAs: 'pDiagramBpmnDataDefinitionsUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Checkbox, Fieldset, InputText, Select],
    template: `
        @for (round of [inspector.rollback()]; track round) {
            @if (inspector.node(); as node) {
                @if (node.kind === 'dataReference') {
                    <p-fieldset class="p-diagram-section" legend="Data reference" [toggleable]="true">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-kind'">Data kind</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-kind'"
                                [options]="inspector.dataKindChoices"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="node.dataKind"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.dataKind($event)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-definition'">Definition</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-definition'"
                                placeholder="Unbound"
                                [showClear]="true"
                                [options]="definitionsOfKind(node.dataKind)"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="node.definitionId ?? null"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.reference($event ?? '', state.value)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-state'">State</label>
                            <input #state pInputText class="p-inputtext-sm" [id]="id + '-state'" [value]="node.state ?? ''" [disabled]="inspector.disabled()" (change)="inspector.reference(node.definitionId ?? '', state.value)" />
                        </div>
                        <p-button label="Duplicate reference" size="small" severity="secondary" [outlined]="true" [disabled]="inspector.disabled()" (onClick)="inspector.duplicateReference()" />
                    </p-fieldset>
                }
                @if (node.kind === 'dataInput' || node.kind === 'dataOutput') {
                    <p-fieldset class="p-diagram-section" [legend]="node.kind === 'dataInput' ? 'Process input' : 'Process output'" [toggleable]="true">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-pname'">Name</label>
                            <input
                                #pname
                                pInputText
                                class="p-inputtext-sm"
                                [id]="id + '-pname'"
                                [value]="node.name ?? ''"
                                [disabled]="inspector.disabled()"
                                (change)="inspector.processIO(pname.value, node.itemDefinitionId ?? '', pstate.value, node.isCollection === true)"
                            />
                        </div>
                        <div class="p-diagram-grid">
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-pitem'">Item definition</label>
                                <p-select
                                    size="small"
                                    appendTo="body"
                                    [inputId]="id + '-pitem'"
                                    placeholder="Unspecified"
                                    [showClear]="true"
                                    [options]="inspector.itemChoices()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="node.itemDefinitionId ?? null"
                                    [disabled]="inspector.disabled()"
                                    (ngModelChange)="inspector.processIO(pname.value, $event ?? '', pstate.value, node.isCollection === true)"
                                />
                            </div>
                            <div class="p-diagram-field">
                                <label class="p-diagram-field-label" [attr.for]="id + '-pstate'">State</label>
                                <input
                                    #pstate
                                    pInputText
                                    class="p-inputtext-sm"
                                    [id]="id + '-pstate'"
                                    [value]="node.state ?? ''"
                                    [disabled]="inspector.disabled()"
                                    (change)="inspector.processIO(pname.value, node.itemDefinitionId ?? '', pstate.value, node.isCollection === true)"
                                />
                            </div>
                        </div>
                    </p-fieldset>
                }
                @if (node.kind === 'task' || node.kind === 'call' || node.kind === 'event' || node.kind === 'boundary') {
                    <p-fieldset class="p-diagram-section" legend="Local IO" [toggleable]="true">
                        @for (entry of ios(); track entry.item.id) {
                            <div class="p-diagram-row">
                                <span class="p-diagram-field-label">{{ entry.direction === 'inputs' ? 'In' : 'Out' }}</span>
                                <input pInputText class="p-inputtext-sm" [attr.aria-label]="'IO ID of ' + entry.item.id" [value]="entry.item.id" [disabled]="inspector.disabled()" (change)="inspector.renameIO(entry.item.id, value($event))" />
                                <p-button
                                    icon="pi pi-times"
                                    size="small"
                                    severity="secondary"
                                    [text]="true"
                                    [attr.aria-label]="'Remove ' + entry.item.id"
                                    [disabled]="inspector.disabled()"
                                    (onClick)="inspector.removeIO(entry.direction, entry.item.id)"
                                />
                            </div>
                        }
                        <div class="p-diagram-row">
                            <p-select
                                size="small"
                                appendTo="body"
                                ariaLabel="IO direction"
                                [options]="inspector.ioDirectionChoices"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="inspector.newIoDirection()"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.newIoDirection.set($event)"
                            />
                            <input #ioid pInputText class="p-inputtext-sm" placeholder="IO ID" aria-label="New IO ID" [disabled]="inspector.disabled()" />
                            <p-button
                                label="Add"
                                size="small"
                                severity="secondary"
                                [outlined]="true"
                                [disabled]="inspector.disabled()"
                                (onClick)="inspector.saveIO(inspector.newIoDirection(), ioid.value, ioid.value, '', '', false); ioid.value = ''"
                            />
                            <p-button label="Clear" size="small" severity="secondary" [text]="true" [disabled]="inspector.disabled() || !ios().length" (onClick)="inspector.clearIO()" />
                        </div>
                    </p-fieldset>
                }
            }
            <p-fieldset class="p-diagram-section" legend="Page data definitions" [toggleable]="true" [collapsed]="true">
                <div class="p-diagram-field">
                    <span class="p-diagram-field-label">Item definitions</span>
                    @for (item of inspector.catalog().items; track item.id) {
                        <div class="p-diagram-row">
                            <span>{{ item.name ?? item.id }}{{ item.isCollection ? ' (collection)' : '' }}</span>
                            <p-button label="Collection" size="small" severity="secondary" [text]="true" [disabled]="inspector.pageDisabled()" (onClick)="inspector.toggleItemCollection(item.id)" />
                            <p-button icon="pi pi-times" size="small" severity="secondary" [text]="true" [attr.aria-label]="'Remove item ' + item.id" [disabled]="inspector.pageDisabled()" (onClick)="inspector.removeItem(item.id)" />
                        </div>
                    }
                    <div class="p-diagram-row">
                        <input #itemid pInputText class="p-inputtext-sm" placeholder="Item ID" aria-label="New item definition ID" [disabled]="inspector.pageDisabled()" />
                        <p-button label="Add item" size="small" severity="secondary" [outlined]="true" [disabled]="inspector.pageDisabled()" (onClick)="inspector.addItem(itemid.value, '', false); itemid.value = ''" />
                    </div>
                </div>
                <div class="p-diagram-field">
                    <span class="p-diagram-field-label">Data definitions</span>
                    @for (def of inspector.catalog().definitions; track def.id) {
                        <div class="p-diagram-row">
                            <span class="p-diagram-field-label">{{ def.kind === 'store' ? 'Store' : 'Object' }}</span>
                            <input pInputText class="p-inputtext-sm" [attr.aria-label]="'Name of ' + def.id" [value]="def.name ?? ''" [disabled]="inspector.pageDisabled()" (change)="inspector.definitionName(def.id, value($event))" />
                            <p-button icon="pi pi-times" size="small" severity="secondary" [text]="true" [attr.aria-label]="'Remove definition ' + def.id" [disabled]="inspector.pageDisabled()" (onClick)="inspector.removeDataDefinition(def.id)" />
                        </div>
                    }
                    <div class="p-diagram-row">
                        <p-select
                            size="small"
                            appendTo="body"
                            ariaLabel="New definition kind"
                            [options]="inspector.dataKindChoices"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="inspector.newDefKind()"
                            [disabled]="inspector.pageDisabled()"
                            (ngModelChange)="inspector.newDefKind.set($event)"
                        />
                        <input #defid pInputText class="p-inputtext-sm" placeholder="ID" aria-label="New definition ID" [disabled]="inspector.pageDisabled()" />
                        <input #defname pInputText class="p-inputtext-sm" placeholder="Name" aria-label="New definition name" [disabled]="inspector.pageDisabled()" />
                        <p-button
                            label="Add definition"
                            size="small"
                            severity="secondary"
                            [outlined]="true"
                            [disabled]="inspector.pageDisabled()"
                            (onClick)="inspector.addDataDefinition(inspector.newDefKind(), defid.value, defname.value, '', false); defid.value = ''; defname.value = ''"
                        />
                    </div>
                </div>
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-data-definitions-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-data-definitions' }
})
export class DiagramBpmnDataDefinitionsUI extends BpmnSection {
    protected readonly ios = computed(() => {
        const n = this.inspector.node();

        return [...(n?.io?.inputs ?? []).map((item) => ({ direction: 'inputs' as const, item })), ...(n?.io?.outputs ?? []).map((item) => ({ direction: 'outputs' as const, item }))];
    });

    protected definitionsOfKind(kind: 'object' | 'store') {
        return this.inspector
            .catalog()
            .definitions.filter((d) => d.kind === kind)
            .map((d) => ({ label: d.name ?? d.id, value: d.id }));
    }
}

/**
 * The category catalog of the page and the Group frames: categories and values, the binding of a Group, capture of enclosed members and
 * selection of the recorded members. The catalog stays editable without a selection.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-categories-ui',
    exportAs: 'pDiagramBpmnCategoriesUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Fieldset, InputText, Select],
    template: `
        @for (round of [inspector.rollback()]; track round) {
            @if (inspector.node(); as node) {
                @if (node.kind === 'group') {
                    <p-fieldset class="p-diagram-section" legend="Group" [toggleable]="true">
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-bind'">Category value</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                [inputId]="id + '-bind'"
                                placeholder="Unbound"
                                [showClear]="true"
                                [options]="allValues()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="node.categoryValueId ?? null"
                                [disabled]="inspector.disabled()"
                                (ngModelChange)="inspector.bindGroup($event ?? '')"
                            />
                        </div>
                        <div class="p-diagram-row">
                            <p-button label="Capture enclosed members" size="small" severity="secondary" [outlined]="true" [disabled]="inspector.disabled() || !node.categoryValueId" (onClick)="inspector.captureGroup()" />
                            <p-button label="Select logical members" size="small" severity="secondary" [outlined]="true" [disabled]="!inspector.groupMembers().length" (onClick)="inspector.selectGroupMembers()" />
                            <p-button label="Duplicate group" size="small" severity="secondary" [text]="true" [disabled]="inspector.disabled()" (onClick)="inspector.duplicateGroup()" />
                        </div>
                        <p class="p-diagram-hint">{{ inspector.groupMembers().length }} recorded member{{ inspector.groupMembers().length === 1 ? '' : 's' }}.</p>
                    </p-fieldset>
                }
            }
            <p-fieldset class="p-diagram-section" legend="Page categories" [toggleable]="true" [collapsed]="true">
                <div class="p-diagram-row">
                    <p-select
                        size="small"
                        appendTo="body"
                        ariaLabel="Category"
                        placeholder="No category"
                        [options]="inspector.categoryChoices()"
                        optionLabel="label"
                        optionValue="value"
                        [ngModel]="inspector.activeCategoryId() || null"
                        (ngModelChange)="inspector.chooseCategory($event)"
                    />
                    <input #catid pInputText class="p-inputtext-sm" placeholder="Category ID" aria-label="New category ID" [disabled]="inspector.pageDisabled()" />
                    <p-button label="Add category" size="small" severity="secondary" [outlined]="true" [disabled]="inspector.pageDisabled()" (onClick)="inspector.addCategory(catid.value); catid.value = ''" />
                </div>
                @if (inspector.activeCategory(); as category) {
                    <div class="p-diagram-row">
                        <input #catname pInputText class="p-inputtext-sm" aria-label="Category name" [value]="category.name ?? ''" [disabled]="inspector.pageDisabled()" (change)="inspector.renameCategory(category.id, catname.value)" />
                        <p-button label="Remove category" size="small" severity="secondary" [text]="true" [disabled]="inspector.pageDisabled()" (onClick)="inspector.removeCategory(category.id)" />
                    </div>
                    <div class="p-diagram-row">
                        <p-select
                            size="small"
                            appendTo="body"
                            ariaLabel="Category value"
                            placeholder="No value"
                            [options]="inspector.categoryValueChoices()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="inspector.activeCategoryValueId() || null"
                            (ngModelChange)="inspector.categoryValueId.set($event)"
                        />
                        <input #valid pInputText class="p-inputtext-sm" placeholder="Value ID" aria-label="New value ID" [disabled]="inspector.pageDisabled()" />
                        <p-button label="Add value" size="small" severity="secondary" [outlined]="true" [disabled]="inspector.pageDisabled()" (onClick)="inspector.addCategoryValue(category.id, valid.value); valid.value = ''" />
                    </div>
                    @if (inspector.activeCategoryValue(); as value) {
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-value'">Value text</label>
                            <input
                                #valtext
                                pInputText
                                class="p-inputtext-sm"
                                [id]="id + '-value'"
                                [value]="value.value ?? ''"
                                [disabled]="inspector.pageDisabled()"
                                (change)="inspector.saveCategoryValue(category.id, value.id, valtext.value, members.value)"
                            />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-members'">Members</label>
                            <input
                                #members
                                pInputText
                                class="p-inputtext-sm"
                                [id]="id + '-members'"
                                [value]="value.memberIds.join(', ')"
                                [disabled]="inspector.pageDisabled()"
                                (change)="inspector.saveCategoryValue(category.id, value.id, valtext.value, members.value)"
                            />
                        </div>
                        <p-button label="Remove value" size="small" severity="secondary" [text]="true" [disabled]="inspector.pageDisabled()" (onClick)="inspector.removeCategoryValue(category.id, value.id)" />
                    }
                }
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-categories-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-categories' }
})
export class DiagramBpmnCategoriesUI extends BpmnSection {
    protected readonly allValues = computed(() => this.inspector.categories().categories.flatMap((c) => c.values.map((v) => ({ label: `${c.name ?? c.id}: ${v.value ?? v.id}`, value: v.id }))));
}

/**
 * The message of the last edit and the completeness warnings of the page.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-status-ui',
    exportAs: 'pDiagramBpmnStatusUI',
    standalone: true,
    template: `
        <div class="p-diagram-bpmn-status" role="status">
            <span>{{ inspector.feedback() }}</span>
            <span>{{ inspector.warnings().length }} completeness warning{{ inspector.warnings().length === 1 ? '' : 's' }}</span>
        </div>
        @if (inspector.warnings().length) {
            <ul class="p-diagram-bpmn-warnings">
                @for (warning of inspector.warnings(); track warning.code + warning.id) {
                    <li>
                        <strong>{{ warning.id }}</strong
                        >: {{ warning.message }}
                    </li>
                }
            </ul>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-status-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-status' }
})
export class DiagramBpmnStatusUI extends BpmnSection {}

/**
 * The complete BPMN inspector: an editable form for the selected node or flow, and for the page catalogs, built from independently placeable
 * sections. Keep it inside `p-diagram-bpmn-root`; it edits the first selected record unless `entityId` is given.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-inspector-ui',
    exportAs: 'pDiagramBpmnInspectorUI',
    standalone: true,
    imports: [DiagramBpmnClassificationUI, DiagramBpmnEventsUI, DiagramBpmnActivityUI, DiagramBpmnRoutingUI, DiagramBpmnConnectionsUI, DiagramBpmnDataDefinitionsUI, DiagramBpmnCategoriesUI, DiagramBpmnStatusUI],
    template: `
        @if (node() || flow()) {
            <p-diagram-bpmn-classification-ui />
            <p-diagram-bpmn-events-ui />
            <p-diagram-bpmn-activity-ui />
            <p-diagram-bpmn-routing-ui />
            <p-diagram-bpmn-connections-ui />
        } @else {
            <p class="p-diagram-bpmn-empty">Select a BPMN element or flow.</p>
        }
        <p-diagram-bpmn-data-definitions-ui />
        <p-diagram-bpmn-categories-ui />
        <p-diagram-bpmn-status-ui />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_BPMN_INSPECTOR, useExisting: forwardRef(() => DiagramBpmnInspectorUI) }],
    host: { class: 'p-diagram-bpmn-inspector-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-inspector' }
})
export class DiagramBpmnInspectorUI extends DiagramBpmnInspectorModel {}
