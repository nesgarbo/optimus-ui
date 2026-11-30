import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramCommand } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { PipelineIcon } from '@/doc/diagram/data-pipeline-lab/pipeline-icon';
import { PipelineTrace } from '@/doc/diagram/data-pipeline-lab/pipeline-trace';
import { OPERATORS, PRESETS, PORTS, money, pipelineResetCommands, pipelineConnections, pipelineDocument, pipelinePolicy, type PipelineRow } from '@/doc/diagram/data-pipeline-lab/fixture';
import { evaluatePipeline, type PipelineDiagnostic } from '@/doc/diagram/data-pipeline-lab/evaluate';
import { PipelineRun, type RunState } from '@/doc/diagram/data-pipeline-lab/run';
import { pipelineStyles } from '@/doc/diagram/data-pipeline-lab/styles';

function createStore() {
    const result = createDiagramStore(pipelineDocument());

    if (result.ok === false) throw new Error('Invalid order pipeline: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-data-pipeline-lab-workbench-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, DiagramModule, DiagramCommandButton, FormsModule, ButtonDirective, Select, Checkbox, InputText, PipelineIcon, PipelineTrace],
    template: `
        <app-docsectiontext>
            <p>
                Thirty fictional studio orders join a six-product catalog. Ten purpose-built operators normalize SKUs, join prices, filter payment state, split validation outcomes, group revenue and separate review holds from hard rejects. Row
                previews and counts from the sample fill the canvas immediately, and all data stays in memory.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="pipeline-lab">
                <p-diagram-root
                    #diagram="pDiagramRoot"
                    [store]="store"
                    pageId="pipeline"
                    [editingOptions]="{ constraints: policy }"
                    [connectionOptions]="connections"
                    [aidOptions]="{ grid: false, geometry: true, snap: false }"
                    [navigationOptions]="{ fitMaxZoom: 1 }"
                    [showDefaultDiagnostics]="false"
                >
                    <diagram-example-export filename="data-pipeline-lab" />
                    <header class="pipeline-header">
                        <div>
                            <h3>Data Pipeline Lab</h3>
                            <p>Orders. Two inputs. Three outcomes. <span>Fictional local data</span></p>
                        </div>
                        <div class="pipeline-actions" role="group" aria-label="Pipeline actions">
                            <button pButton type="button" (click)="start()" [disabled]="!!plan().diagnostics.length"><pipeline-icon name="play" />Run flow</button>
                            @if (execution().running) {
                                <button pButton severity="secondary" [outlined]="true" type="button" (click)="run.pause()">Pause</button>
                            } @else if (execution().plan && !execution().complete) {
                                <button pButton severity="secondary" [outlined]="true" type="button" (click)="run.resume()">Resume</button>
                            }
                            <button pButton severity="secondary" [text]="true" type="button" (click)="step()" [disabled]="!!plan().diagnostics.length || execution().complete">Step</button>
                            <button pButton severity="secondary" [text]="true" type="button" (click)="reset()">Reset</button>
                        </div>
                    </header>
                    <div class="pipeline-options">
                        <div class="pipeline-field">
                            <label for="pipeline-preset">Order batch</label
                            ><p-select
                                inputId="pipeline-preset"
                                ariaLabel="Order batch"
                                [options]="presets"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="data('orders')['preset']"
                                (ngModelChange)="configure('orders', 'preset', $event)"
                                appendTo="body"
                            />
                        </div>
                        <div class="pipeline-field">
                            <label for="pipeline-operator">Inspect operator</label
                            ><p-select
                                #operatorChoice
                                inputId="pipeline-operator"
                                ariaLabel="Inspect operator"
                                [options]="operators"
                                optionLabel="name"
                                optionValue="id"
                                placeholder="Choose a stage"
                                [ngModel]="selected()?.id ?? null"
                                (ngModelChange)="inspect($event, true)"
                                appendTo="body"
                            />
                        </div>
                        <button pButton severity="secondary" [outlined]="true" type="button" (click)="challenge()">Supplier handoff challenge</button>
                    </div>
                    <section class="pipeline-outputs" aria-label="Live pipeline output">
                        @if (plan().diagnostics.length) {
                            <div class="pipeline-problem" role="status">
                                <pipeline-icon name="exclamation-triangle" />
                                <div>
                                    <strong>Pipeline needs repair</strong>
                                    <p>{{ plan().diagnostics[0].message }}</p>
                                </div>
                                <button pButton severity="secondary" [outlined]="true" type="button" (click)="inspect(plan().diagnostics[0].nodeId, true)">Inspect input</button>
                            </div>
                        } @else {
                            <div class="pipeline-outcomes">
                                @for (branch of branches; track branch.id) {
                                    <button pButton severity="secondary" [text]="true" type="button" [attr.aria-pressed]="branchId() === branch.id" (click)="chooseBranch(branch.id)">
                                        <pipeline-icon [name]="branch.icon" /><strong>{{ stage(branch.id)?.rows?.length ?? 0 }}</strong> {{ branch.name }}
                                    </button>
                                }
                                <span>{{ stage('filter')?.note }} · revision {{ revision() }}</span>
                            </div>
                            <div class="pipeline-output-content">
                                <div class="pipeline-revenue">
                                    <h4>{{ summaryCaption() }}</h4>
                                    <strong>{{ money(revenue()) }}</strong>
                                    <div class="pipeline-groups">
                                        @for (r of stage('summary')?.rows ?? []; track r.id) {
                                            <span
                                                >{{ r.category }} <b>{{ money(r.totalCents) }}</b></span
                                            >
                                        } @empty {
                                            <span>No accepted revenue. Change the rules or input.</span>
                                        }
                                    </div>
                                </div>
                                <div class="pipeline-record-picker">
                                    <label for="pipeline-record">{{ branchName() }} · inspect an order</label
                                    ><p-select
                                        inputId="pipeline-record"
                                        ariaLabel="Inspect order"
                                        [options]="recordChoices()"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="recordId()"
                                        (ngModelChange)="recordId.set($event)"
                                        placeholder="Choose an order to trace"
                                        appendTo="body"
                                    />
                                    @if (record(); as r) {
                                        <p>
                                            <b>{{ r.id }}</b> {{ r.label }} · {{ r.reason || money(r.totalCents) }}
                                        </p>
                                    } @else {
                                        <p>{{ branchRows().length ? 'Choose a record to follow its lineage on the canvas.' : 'This branch is empty at the current rules.' }}</p>
                                    }
                                </div>
                            </div>
                        }
                    </section>
                    <div class="pipeline-workbench">
                        <div class="pipeline-tools" role="group" aria-label="Pipeline navigation and history">
                            @for (tool of tools; track tool.command) {
                                @if (tool.command === 'undo' || tool.command === 'redo') {
                                    <button
                                        pButton
                                        severity="secondary"
                                        [text]="true"
                                        type="button"
                                        [disabled]="tool.command === 'undo' ? !history().undo : !history().redo"
                                        (click)="travel(tool.command)"
                                        [attr.aria-label]="tool.label"
                                        [attr.title]="tool.label"
                                    >
                                        <pipeline-icon [name]="tool.icon" />
                                    </button>
                                } @else {
                                    <button pButton severity="secondary" [text]="true" type="button" [pDiagramCommand]="tool.command" [attr.aria-label]="tool.label" [attr.title]="tool.label"><pipeline-icon [name]="tool.icon" /></button>
                                }
                            }
                            <span>{{ zoomPercent() }}%</span><span class="pipeline-legend">Accepted paths above · review and rejects below</span>
                        </div>
                        <p-diagram-viewport label="Branched order transformation canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0 }"
                            ><pipeline-trace [root]="diagram" [connectors]="traceLinks()" [running]="execution().running"
                        /></p-diagram-viewport>
                        @if (configOpen()) {
                            <aside class="pipeline-config" aria-label="Operator configuration" (keydown.escape)="closeConfig(); $event.stopPropagation()">
                                <div class="pipeline-config-head">
                                    <h4>{{ selected()?.name }}</h4>
                                    <button #closeButton pButton severity="secondary" [text]="true" type="button" aria-label="Close operator configuration" (click)="closeConfig()"><pipeline-icon name="times" /></button>
                                </div>
                                @if (selected(); as op) {
                                    <p>{{ op.summary }}</p>
                                    @switch (op.id) {
                                        @case ('normalize') {
                                            <div class="pipeline-check">
                                                <p-checkbox inputId="pipeline-normalize" [binary]="true" [ngModel]="data(op.id)['normalize']" (ngModelChange)="configure(op.id, 'normalize', $event)" /><label for="pipeline-normalize"
                                                    >Trim and uppercase SKU</label
                                                >
                                            </div>
                                            <p>Turn this off to see unmatched lowercase source SKUs.</p>
                                        }
                                        @case ('filter') {
                                            <div class="pipeline-check">
                                                <p-checkbox inputId="pipeline-paid" [binary]="true" [ngModel]="data(op.id)['paidOnly']" (ngModelChange)="configure(op.id, 'paidOnly', $event)" /><label for="pipeline-paid">Keep paid orders only</label>
                                            </div>
                                        }
                                        @case ('validate') {
                                            <div class="pipeline-field">
                                                <label for="pipeline-limit">Maximum units per order · 1–20</label
                                                ><input
                                                    pInputText
                                                    id="pipeline-limit"
                                                    type="number"
                                                    min="1"
                                                    max="20"
                                                    step="1"
                                                    [ngModel]="quantityDraft()"
                                                    (ngModelChange)="quantityDraft.set($event)"
                                                    (blur)="saveLimit()"
                                                    (keydown.enter)="saveLimit(); $event.stopPropagation()"
                                                    (keydown.escape)="quantityDraft.set(Number(data('validate')['maxQuantity'])); $event.stopPropagation()"
                                                />
                                            </div>
                                            <p>Enter or leave the field to save; Escape restores the saved limit. Larger orders go to review.</p>
                                        }
                                        @case ('join') {
                                            <p>Two independent inputs are required. Unmatched SKUs stay in the left join and become hard rejects. The supplier challenge disconnects only Catalog.</p>
                                        }
                                        @case ('review') {
                                            <p>Unavailable products and large quantities are held for review. Unknown SKUs and invalid quantities flow to Rejected orders.</p>
                                        }
                                        @case ('summary') {
                                            <p>Only connected input rows are grouped. Accepted → Revenue is the authored safe route; reconnecting Join bypasses validation and changes these illustrative totals.</p>
                                        }
                                    }
                                    @if (inputPorts().length) {
                                        <div class="pipeline-field">
                                            <label for="pipeline-input">Input port</label
                                            ><p-select inputId="pipeline-input" ariaLabel="Input port" [options]="inputPorts()" optionLabel="label" optionValue="id" [ngModel]="inputPort()" (ngModelChange)="chooseInput($event)" appendTo="body" />
                                        </div>
                                        <p>Current source: {{ inputName() }}</p>
                                        <div class="pipeline-field">
                                            <label for="pipeline-upstream">Source output</label
                                            ><p-select
                                                inputId="pipeline-upstream"
                                                ariaLabel="Source output"
                                                [options]="upstreamChoices()"
                                                optionLabel="label"
                                                optionValue="value"
                                                [ngModel]="upstream()"
                                                (ngModelChange)="upstream.set($event)"
                                                appendTo="body"
                                            />
                                        </div>
                                        <div class="pipeline-actions">
                                            <button pButton severity="secondary" [outlined]="true" type="button" (click)="connectInput()" [disabled]="!upstream()">Connect input</button
                                            ><button pButton severity="secondary" [text]="true" type="button" (click)="disconnect()">Disconnect</button>
                                        </div>
                                    }
                                    @if (diagnostic(op.id); as d) {
                                        <p class="pipeline-error" role="status">{{ d.message }}</p>
                                    }
                                    <button pButton severity="secondary" [text]="true" type="button" (click)="findOperator(op.id)">Find operator</button>
                                }
                            </aside>
                        }
                    </div>
                    <section class="pipeline-lineage" aria-label="Selected order lineage">
                        <div class="pipeline-lineage-head">
                            <h4>{{ recordId() ? 'Lineage · ' + recordId() : 'Trace an order through the graph' }}</h4>
                            <span>{{ execution().running ? 'Running · ' + operator(activeStage()?.nodeId ?? '')?.name : execution().complete ? 'Walkthrough complete' : 'Live results · changes evaluate immediately' }}</span>
                        </div>
                        @if (recordId() && lineage().length) {
                            <div class="pipeline-lineage-stages">
                                @for (s of lineage(); track s.nodeId) {
                                    <button pButton severity="secondary" [text]="true" type="button" (click)="inspect(s.nodeId, true)">
                                        <b>{{ operator(s.nodeId)?.name }}</b
                                        ><span>{{ lineageDetail(s.nodeId) }}</span>
                                    </button>
                                }
                            </div>
                        } @else {
                            <p>Choose Accepted, Review or Rejected, then inspect a record. Its before/after SKU, quantity, price and outcome appear here and its route lights up on the canvas.</p>
                        }
                        <p class="pipeline-status" role="status" aria-live="polite">
                            {{ rejection()?.message ?? (activeStage() ? operator(activeStage()!.nodeId)?.name + '. ' + activeStage()!.note + (execution().complete ? '. Walkthrough complete.' : '') : execution().notice) }}
                        </p>
                    </section>
                    <article
                        *pDiagramNodeDef="'pipeline-operator'; let node = node"
                        class="pipeline-operator"
                        [attr.data-operator]="node.id"
                        [attr.data-kind]="node.data?.['kind']"
                        [class.pipeline-operator-active]="activeStage()?.nodeId === node.id"
                        [class.pipeline-operator-lineage]="inLineage(node.id)"
                        [class.pipeline-operator-error]="diagnostic(node.id)"
                    >
                        <div class="pipeline-operator-head">
                            <pipeline-icon [name]="operator(node.id)?.icon ?? 'database'" /><strong>{{ operator(node.id)?.name }}</strong
                            ><button
                                pButton
                                severity="secondary"
                                [text]="true"
                                type="button"
                                aria-label="Inspect {{ operator(node.id)?.name }}"
                                (pointerdown)="$event.stopPropagation()"
                                (keydown)="$event.stopPropagation()"
                                (click)="$event.stopPropagation(); inspect(node.id, false, $event)"
                            >
                                <pipeline-icon name="sliders-h" />
                            </button>
                        </div>
                        <div class="pipeline-counts">
                            {{ stage(node.id)?.inputCount ?? 0 }} in <span>{{ stage(node.id)?.rows?.length ?? 0 }} {{ node.id === 'summary' ? 'groups' : node.id === 'review' ? 'held' : node.id === 'validate' ? 'accepted' : 'out' }}</span>
                        </div>
                        <div class="pipeline-mini-rows">
                            @for (r of stage(node.id)?.rows?.slice(0, 2) ?? []; track r.id) {
                                <div [class.pipeline-mini-selected]="r.members.includes(recordId())">
                                    <code>{{ node.id === 'summary' ? r.category : r.id }}</code
                                    ><span>{{ miniDetail(node.id, r) }}</span>
                                </div>
                            } @empty {
                                <p>{{ diagnostic(node.id) ? 'Input needs repair' : 'No rows in this branch' }}</p>
                            }
                        </div>
                        <p class="pipeline-node-note">{{ diagnostic(node.id)?.message ?? stage(node.id)?.note }}</p>
                        @if (node.id === 'join') {
                            <div class="pipeline-port-labels"><span>Orders + Catalog</span><b>→ Enriched</b></div>
                        }
                        @if (node.id === 'validate') {
                            <div class="pipeline-port-labels">
                                <span>Accepted {{ stage(node.id)?.outputs?.['validate-accepted']?.length ?? 0 }}</span
                                ><b>Issues {{ stage(node.id)?.outputs?.['validate-issues']?.length ?? 0 }}</b>
                            </div>
                        }
                    </article>
                </p-diagram-root>
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <ol class="list-decimal pl-6 grid gap-2">
                <li>
                    The authored Studio restock graph produces <b>20 Accepted</b>, <b>4 Review</b> and <b>3 Rejected</b> orders and leaves out three unpaid orders. Accepted revenue is <b>$1,370.55</b>: gear $694.50, lighting $199.80 and prints
                    $476.25. The values are illustrative USD computed from integer cents.
                </li>
                <li>
                    Choose <b>Review</b> or <b>Rejected</b>, then an <i>Inspect order</i> record. The operators that really hold the record highlight the saved connections on the canvas. The lineage strip shows the SKU before and after, the joined
                    product and price and the final issue, and each stage button reveals and configures its operator. Accepted records also appear in the membership of their revenue category.
                </li>
                <li>
                    Inspect <b>Normalize SKU</b> and clear <i>Trim and uppercase SKU</i>: seven more paid orders become unknown-SKU rejects. <i>Payment filter</i> can include unpaid orders and <i>Validate orders</i> changes the maximum units from 1
                    to 20. Press Enter or leave the quantity field to save it; Escape restores the saved draft. Results change as soon as an edit is committed.
                </li>
                <li>
                    Choose <b>Supplier handoff challenge</b>. The real Catalog connection is removed and the independent Orders input stays. <i>Join catalog</i> explains its missing Catalog input. The inspector selects Catalog and the output of
                    Product catalog, and <b>Connect input</b> repairs the real graph and restores live results. Undo and Redo reverse the challenge and the repair independently: the history toolbar uses the public store history, so the removal of a
                    connector stays undoable while node deletion is constrained. Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z (or Ctrl/Cmd+Y) use the same history and keep native editing in the text fields.
                </li>
                <li>
                    Choose <b>Launch day · 32 orders</b> for another product mix and larger orders. <b>Run flow</b>, Pause, Resume and Step give an optional finite walkthrough that highlights incoming routes without hiding live results or writing
                    model history. Reset restores the authored graph and settings in one undoable transaction.
                </li>
            </ol>
            <p>
                The inspect buttons on the nodes and the named <i>Inspect operator</i> selector open the same contextual configuration; Escape closes it and returns focus to its opener. Selects use the arrows and Enter and checkboxes use Space.
                <i>Input port</i> chooses each join input independently, <i>Source output</i> names operator, port and row type, and <b>Connect input</b> uses the public create and reconnect commands. Incompatible types, occupied inputs, cycles and
                wrong directions return Diagram diagnostics and leave the saved graph unchanged. The pointer Connect tool and the endpoint gestures stay available, and Find operator, Pan, zoom and Fit give manual navigation. Below the width that
                shows the whole graph readably the join opens at 90% scale, and named selection reveals other stages instead of shrinking every label.
            </p>
        </app-docsectiontext>
    `,
    styles: pipelineStyles,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DataPipelineLabWorkbenchDoc {
    readonly root = viewChild(DiagramRoot);
    readonly operatorChoice = viewChild<unknown, ElementRef<HTMLElement>>('operatorChoice', { read: ElementRef });
    readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
    readonly store = createStore();
    readonly revision = signal(this.store.revision);
    readonly model = computed(() => {
        this.revision();

        return this.store.getSnapshot();
    });
    readonly plan = computed(() => evaluatePipeline(this.model()));
    readonly execution = signal<RunState>({ plan: null, revision: -1, index: -1, running: false, complete: false, notice: 'Live evaluation ready. Select an order or run the flow.' });
    readonly run = new PipelineRun(
        () => this.store.revision,
        (s) => this.execution.set(s)
    );
    readonly presets = PRESETS;
    readonly operators = [...OPERATORS];
    readonly policy = pipelinePolicy;
    readonly connections = pipelineConnections;
    readonly money = money;
    readonly Number = Number;
    readonly configOpen = signal(false);
    readonly inputPort = signal('');
    readonly upstream = signal('');
    readonly quantityDraft = signal(5);
    readonly rejection = signal<PipelineDiagnostic | null>(null);
    readonly branchId = signal('accepted');
    readonly recordId = signal('S01');
    readonly branches = [
        { id: 'accepted', name: 'Accepted', icon: 'check-circle' },
        { id: 'review', name: 'Review', icon: 'exclamation-triangle' },
        { id: 'reject', name: 'Rejected', icon: 'times' }
    ];
    readonly tools = [
        { command: 'select', label: 'Select operator tool', icon: 'arrow-up-left' },
        { command: 'pan', label: 'Pan pipeline', icon: 'arrows-alt' },
        { command: 'connect', label: 'Connect ports', icon: 'sync' },
        { command: 'zoom-out', label: 'Zoom out', icon: 'search-minus' },
        { command: 'zoom-in', label: 'Zoom in', icon: 'search-plus' },
        { command: 'fit', label: 'Fit pipeline', icon: 'expand' },
        { command: 'undo', label: 'Undo pipeline edit', icon: 'undo' },
        { command: 'redo', label: 'Redo pipeline edit', icon: 'reply' }
    ];
    readonly selected = computed(() => this.operator(this.root()?.interaction().selectedIds[0] ?? ''));
    readonly activeStage = computed(() => this.execution().plan?.stages[this.execution().index]);
    readonly zoomPercent = computed(() => Math.round((this.root()?.interaction().viewport.zoom ?? 1) * 100));
    readonly summaryCaption = computed(() => {
        const edge = this.model().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === 'summary');

        return edge?.source.kind === 'node' && edge.source.portId === 'validate-accepted' ? 'Accepted revenue' : 'Revenue from edited input';
    });
    readonly revenue = computed(() => this.stage('summary')?.rows.reduce((sum, r) => sum + r.totalCents, 0) ?? 0);
    readonly branchName = computed(() => this.branches.find((b) => b.id === this.branchId())?.name ?? 'Accepted');
    readonly branchRows = computed(() => this.stage(this.branchId())?.rows ?? []);
    readonly recordChoices = computed(() => this.branchRows().map((r) => ({ label: r.id + ' · ' + r.label, value: r.id })));
    readonly record = computed(() => this.branchRows().find((r) => r.id === this.recordId()));
    readonly lineage = computed(() => (this.record() ? this.plan().stages.filter((s) => s.nodeId !== 'catalog' && [...s.rows, ...Object.values(s.outputs).flat()].some((r) => r.members.includes(this.recordId()))) : []));
    readonly traceLinks = computed(() => {
        const ids = new Set(this.lineage().map((s) => s.nodeId)),
            active = this.activeStage()?.nodeId;

        return this.model()
            .connectors.filter((e) => e.source.kind === 'node' && e.target.kind === 'node' && (this.execution().running ? e.target.nodeId === active : ids.has(e.source.nodeId) && ids.has(e.target.nodeId)))
            .map((e) => e.id);
    });
    readonly inputPorts = computed(() => (this.selected() ? PORTS[this.selected()!.id].filter((p) => p.direction === 'input') : []));
    readonly upstreamChoices = computed(() => OPERATORS.flatMap((op) => PORTS[op.id].filter((p) => p.direction === 'output').map((p) => ({ label: op.name + ' · ' + p.label + ' (' + p.type + ')', value: op.id + ':' + p.id }))));
    readonly pointerRejection = computed<PipelineDiagnostic | null>(() => {
        const root = this.root();

        if (!root) return null;

        root.interaction();
        const state = root.session().connections.getSnapshot();

        if (state.status !== 'rejected' || !state.diagnostics[0] || state.request?.revision !== this.store.revision) return null;

        return { nodeId: this.selected()?.id ?? 'join', code: 'incompatible', message: this.connectionMessage(state.diagnostics[0].message) };
    });
    readonly history = computed(() => {
        this.revision();

        return { undo: this.store.canUndo, redo: this.store.canRedo };
    });
    travel(kind: 'undo' | 'redo'): void {
        this.root()?.session().connections.cancel();
        this.store[kind]('pipeline-history-' + ++this.count);
    }
    private count = 0;
    private opener?: HTMLElement;
    private focusConfig = false;
    operator(id: string) {
        return OPERATORS.find((op) => op.id === id);
    }
    data(id: string) {
        return this.model().nodes.find((n) => n.id === id)?.data ?? {};
    }
    stage(id: string) {
        return this.plan().stages.find((s) => s.nodeId === id);
    }
    inLineage(id: string) {
        return this.lineage().some((s) => s.nodeId === id);
    }
    diagnostic(id: string) {
        return this.rejection()?.nodeId === id ? this.rejection() : this.pointerRejection()?.nodeId === id ? this.pointerRejection() : this.plan().diagnostics.find((d) => d.nodeId === id);
    }
    miniDetail(id: string, r: PipelineRow): string {
        return id === 'summary' ? money(r.totalCents) : id === 'orders' || id === 'normalize' ? r.sku + ' ×' + r.quantity : id === 'catalog' ? r.label + ' ' + money(r.unitCents) : r.reason || r.label + ' ' + money(r.totalCents);
    }
    lineageDetail(id: string): string {
        const stage = this.stage(id);
        const r = stage ? [...stage.rows, ...Object.values(stage.outputs).flat()].find((r) => r.members.includes(this.recordId())) : undefined;

        return r ? this.miniDetail(id, r) : '';
    }
    inputName(): string {
        const e = this.model().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === this.selected()?.id && e.target.portId === this.inputPort());

        return e?.source.kind === 'node' ? (this.operator(e.source.nodeId)?.name ?? 'Unknown') + ' · ' + e.source.portId : 'Not connected';
    }
    configure(id: string, key: string, value: string | number | boolean): void {
        if (!this.operator(id)) return;

        this.commit([{ kind: 'update', collection: 'nodes', id, changes: { data: { ...JSON.parse(JSON.stringify(this.data(id))), [key]: value } } }]);
    }
    private commit(commands: DiagramCommand[]): void {
        const r = this.store.transact({ id: 'order-edit-' + ++this.count, origin: { kind: 'user' }, commands });

        if (r.status === 'rejected') this.rejection.set({ nodeId: this.selected()?.id ?? 'join', code: 'invalid-input', message: r.diagnostics[0]?.message ?? 'Edit rejected.' });
    }
    saveLimit(): void {
        this.configure('validate', 'maxQuantity', this.quantityDraft());
    }
    start(play = true): void {
        this.root()?.session().connections.cancel();
        this.rejection.set(null);
        this.run.start(this.plan(), this.store.revision, play);
    }
    step(): void {
        if (!this.execution().plan) this.start(false);
        else this.run.step();
    }
    chooseBranch(id: string): void {
        this.branchId.set(id);
        this.recordId.set(this.stage(id)?.rows[0]?.id ?? '');
    }
    chooseInput(port: string): void {
        this.inputPort.set(port);
        const e = this.model().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === this.selected()?.id && e.target.portId === port);

        this.upstream.set(e?.source.kind === 'node' ? e.source.nodeId + ':' + e.source.portId : port === 'join-catalog' ? 'catalog:catalog-out' : '');
    }
    disconnect(): void {
        const edges = this.model().connectors.filter((e) => e.target.kind === 'node' && e.target.nodeId === this.selected()?.id && e.target.portId === this.inputPort());

        if (edges.length) this.commit(edges.map((e) => ({ kind: 'remove', collection: 'connectors', id: e.id })));
    }
    challenge(): void {
        this.inspect('join', true);
        this.chooseInput('join-catalog');
        this.disconnect();
    }
    private connectionMessage(message: string): string {
        if (/cycl|loop/i.test(message)) return 'Cycle blocked. Choose an earlier operator.';

        if (/type/i.test(message)) return 'Row types differ. Choose a matching source output.';

        if (/capacity|attachment/i.test(message)) return 'Input occupied. Reconnect the existing link.';

        if (/direction/i.test(message)) return 'Connect an output to an input.';

        return message;
    }
    connectInput(): void {
        const id = this.selected()?.id,
            [sourceId, portId] = this.upstream().split(':'),
            root = this.root();

        if (!id || !sourceId || !portId || !this.inputPort() || !root) return;

        const editor = root.session().connections,
            edge = this.model().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === id && e.target.portId === this.inputPort()),
            source = { kind: 'node' as const, nodeId: sourceId, portId };
        const result = edge
            ? editor.execute({ kind: 'reconnect', id: edge.id, end: 'source', endpoint: source })
            : editor.execute({ kind: 'create', connector: editor.create(source, { kind: 'node', nodeId: id, portId: this.inputPort() }, 'orthogonal') });

        if (result.status === 'rejected') this.rejection.set({ nodeId: id, code: 'incompatible', message: this.connectionMessage(result.diagnostics[0]?.message ?? 'Connection rejected.') });
        else this.rejection.set(null);
    }
    findOperator(id: string): void {
        const root = this.root();

        if (!root) return;

        if (root.interaction().size.width < 600 && root.interaction().viewport.zoom < 0.8) root.session().zoomAt(0.9);

        root.session().reveal(id);
    }
    inspect(id: string, find = false, event?: Event): void {
        const op = this.operator(id);

        if (!op) return;

        this.opener = (event?.currentTarget as HTMLElement | undefined) ?? this.operatorChoice()?.nativeElement.querySelector<HTMLElement>('[role=combobox]') ?? undefined;
        this.root()?.session().select([id]);
        this.root()?.session().focus(id);
        this.chooseInput(PORTS[op.id].find((p) => p.direction === 'input')?.id ?? '');
        this.quantityDraft.set(Number(this.data('validate')['maxQuantity']));
        this.configOpen.set(true);
        this.focusConfig = true;
        if (find) this.findOperator(id);
    }
    closeConfig(): void {
        this.configOpen.set(false);
        if (this.opener?.isConnected) this.opener.focus({ preventScroll: true });
        else this.operatorChoice()?.nativeElement.querySelector<HTMLElement>('[role=combobox]')?.focus({ preventScroll: true });
    }
    reset(): void {
        this.root()?.session().connections.cancel();
        this.commit(pipelineResetCommands(this.model()));
        this.run.restart();
        this.branchId.set('accepted');
        this.recordId.set('S01');
        this.configOpen.set(false);
    }
    constructor() {
        const unsubscribe = this.store.subscribeCommits((c) => {
            this.revision.set(c.revision);
            this.run.invalidate();
            this.rejection.set(null);
            this.quantityDraft.set(Number(this.data('validate')['maxQuantity']));
            if (!this.branchRows().some((r) => r.id === this.recordId())) this.recordId.set(this.branchRows()[0]?.id ?? '');
        });
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        const historyKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.altKey || event.composedPath().some((el) => el instanceof HTMLElement && (el.matches('input,textarea,select') || el.isContentEditable))) return;

            const key = event.key.toLowerCase();

            if (key !== 'z' && key !== 'y') return;

            event.preventDefault();
            event.stopPropagation();
            this.travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
        };

        const document = inject(DOCUMENT),
            destroy = inject(DestroyRef),
            visibility = () => this.run.visibility(!document.hidden);

        afterNextRender(() => {
            host.addEventListener('keydown', historyKey, true);
            document.addEventListener('visibilitychange', visibility);
            visibility();
        });
        let framed = false;

        afterRenderEffect(() => {
            const root = this.root(),
                size = root?.interaction().size;

            if (root && size && size.width > 0 && !framed) {
                framed = true;
                if (size.width < 600)
                    untracked(() => {
                        root.session().zoomAt(0.9);
                        root.session().reveal('join');
                    });
            }

            const close = this.closeButton();

            if (close && this.focusConfig) {
                this.focusConfig = false;
                untracked(() => close.nativeElement.focus({ preventScroll: true }));
            }
        });
        destroy.onDestroy(() => {
            host.removeEventListener('keydown', historyKey, true);
            document.removeEventListener('visibilitychange', visibility);
            unsubscribe();
            this.run.dispose();
            this.store.dispose();
        });
    }
}
