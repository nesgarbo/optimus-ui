import { DestroyRef, Directive, computed, inject, signal, viewChild } from '@angular/core';
import {
    createGanttModel,
    createGanttStore,
    prepareGanttPrint,
    preflightGanttExport,
    GanttRoot,
    type GanttArtifact,
    type GanttColumn,
    type GanttCommit,
    type GanttDiagnostic,
    type GanttExportContext,
    type GanttExportOptions,
    type GanttExportPlan,
    type GanttPreparedPrint,
    type GanttProjection,
    type GanttResult,
    type GanttTaskInput,
    type GanttTaskRef
} from '@openng/optimus-ui/gantt';
import { downloadArtifact } from '@/doc/gantt/shared/downloadArtifact';

const projectId = 'delivery';
const elapsed = (value: number) => ({ value, unit: 'day' as const, basis: 'elapsed' as const });
const names = ['Design review', 'Build checkout', 'سلام 123 ABC عالم', 'שלום 123 ABC עולם', '計画 中文 日本語'];

const tasks = Array.from({ length: 40 }, (_, index): GanttTaskInput => {
    const task = {
        id: 'task-' + index,
        parentId: 'release',
        order: index,
        name: names[index % 5] + ' ' + (index + 1),
        duration: elapsed(index === 39 ? 30 : index < 2 ? 2 : 2 + (index % 3)),
        ...(index >= 2 && index < 39 ? { constraint: { kind: 'start-not-before', at: new Date(Date.UTC(2026, 10, 16 + (index % 4), 9)).toISOString() } } : {}),
        data: { 'app:team': index % 2 ? 'Engineering' : 'Product' },
        ...(index === 0
            ? {
                  mode: 'manual',
                  start: '2026-11-16T09:00:00Z',
                  finish: '2026-11-18T09:00:00Z',
                  actuals: {
                      start: '2026-11-16T09:00:00Z',
                      duration: elapsed(1),
                      remainingDuration: elapsed(1),
                      segments: [{ id: 'recorded-design', range: { start: '2026-11-16T09:00:00Z', end: '2026-11-17T09:00:00Z' }, protected: true }]
                  }
              }
            : {}),
        ...(index === 1
            ? {
                  segments: [
                      { id: 'first', order: 0, duration: elapsed(1), start: '2026-11-16T09:00:00Z', finish: '2026-11-17T09:00:00Z', locked: false, origin: { kind: 'authored' } },
                      { id: 'second', order: 1, duration: elapsed(1), start: '2026-11-19T09:00:00Z', finish: '2026-11-20T09:00:00Z', locked: false, origin: { kind: 'authored' } }
                  ]
              }
            : {})
    };

    return task as unknown as GanttTaskInput;
});

const created = createGanttModel({
    id: 'output-delivery',
    projects: [{ id: projectId, name: 'Delivery report', zone: 'UTC', anchor: '2026-11-16T09:00:00Z', statusDate: '2026-11-17T09:00:00Z' }],
    customFields: [{ id: 'team', namespace: 'app', name: 'team', owner: 'task', valueType: 'text', required: false }],
    tasks: [{ id: 'release', name: 'Autumn delivery', kind: 'summary' }, ...tasks],
    dependencies: [
        {
            id: 'review-delivery',
            projectId,
            from: { projectId, taskId: 'task-0' },
            to: { projectId, taskId: 'task-39' },
            type: 'FS',
            lag: { kind: 'duration', sign: 1, value: { value: 0, unit: 'hour' }, calendar: { kind: 'successor' } }
        }
    ],
    resources: [{ id: 'team', name: 'Delivery team', scope: { kind: 'project', projectId }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } }],
    assignments: [
        {
            id: 'delivery-team',
            projectId,
            task: { projectId, taskId: 'task-39' },
            resource: { scope: 'project', projectId, resourceId: 'team' },
            kind: 'work',
            units: '1',
            contour: { kind: 'flat' },
            participation: 'driving'
        }
    ]
} as Parameters<typeof createGanttModel>[0]);

if (created.ok === false) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

const model = created.value;

function openStore() {
    const opened = createGanttStore(model, { calculation: { kind: 'project', projectId } });

    if (opened.ok === false) throw new Error(opened.diagnostics.map(({ message }) => message).join('\n'));

    return opened.value;
}

type Format = NonNullable<GanttExportOptions['format']>;
type Report = NonNullable<GanttExportOptions['report']>;
type Scope = NonNullable<GanttExportOptions['scope']>;
type ScopeKind = Scope['kind'];
type PrintReview = { source: GanttExportContext; options: GanttExportOptions; losses: GanttExportPlan['losses'] };

let outputIds = 0;

/**
 * Opening half of the template shared by the visual output, print and portable content demos: the report controls, the print review and the chart.
 */
export const outputWorkspace = `
        <div class="flex min-w-0 flex-col gap-4">
            <p-gantt-root
                scenarioLayout
                #layout="scenarioLayout"
                projectId="delivery"
                [store]="store"
                [columns]="columns"
                [expanded]="expanded()"
                (expandedChange)="expanded.set($event ?? [])"
                [(projection)]="projection"
                [(selection)]="selection"
                [direction]="rtl() ? 'rtl' : 'ltr'"
                [timeDirection]="reverse() ? 'reverse' : 'forward'"
                [baselineIds]="baselineIds()"
                [showDefaultDiagnostics]="false"
                (commit)="acceptCommit($event)"
                style="height: auto"
            >
                <p-gantt-toolbar label="Report controls">
                    <gantt-demo-control-row>
                        <label [for]="formatLabelId">Format<p-select [inputId]="formatLabelId" [options]="formats" optionLabel="label" optionValue="value" appendTo="body" class="w-28" [ngModel]="format()" (ngModelChange)="format.set($event)" /></label>
                        <gantt-demo-disclosure label="Export report">
                            <div class="grid min-w-0 justify-items-start gap-3">
                                <gantt-demo-file label="Choose report font (.ttf)" accept=".ttf,font/ttf" (selected)="loadFont($event)" />
                                <gantt-output-ui #output [options]="options()" (result)="receive($event, output.options())" />
                                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!artifact()" (click)="download()">Download artifact</button>
                            </div>
                        </gantt-demo-disclosure>
                        <gantt-demo-disclosure label="Report options">
                            <div class="grid min-w-0 gap-3">
                                <label class="grid gap-1">Content<p-select ariaLabel="Report content" appendTo="body" [options]="reports" [ngModel]="report()" (ngModelChange)="report.set($event)" /></label>
                                <label class="grid gap-1">Scope<p-select ariaLabel="Report scope" optionLabel="label" optionValue="value" optionDisabled="disabled" appendTo="body" [options]="scopeOptions()" [ngModel]="scope()?.kind ?? 'project'" (ngModelChange)="chooseScope($event)" /></label>
                                <gantt-demo-control-row role="group" aria-label="Report direction">
                                    <label><p-toggleswitch ariaLabel="RTL layout" [ngModel]="rtl()" (ngModelChange)="rtl.set($event)" />RTL</label>
                                    <label><p-toggleswitch ariaLabel="Reverse time" [ngModel]="reverse()" (ngModelChange)="reverse.set($event)" />Reverse time</label>
                                </gantt-demo-control-row>
                                <gantt-demo-control-row role="group" aria-label="Plan actions">
                                    <button pButton severity="secondary" type="button" [text]="true" (click)="toggleExpanded()">{{ collapsed() ? 'Expand' : 'Collapse' }} summary</button>
                                    <button pButton severity="secondary" type="button" [text]="true" (click)="captureBaseline()">Capture baseline</button>
                                </gantt-demo-control-row>
                            </div>
                        </gantt-demo-disclosure>
                        <gantt-demo-disclosure label="Print report">
                            <div class="grid min-w-0 gap-3">
                                <gantt-demo-control-row role="group" aria-label="Print actions">
                                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="prepare()">Prepare print</button>
                                    <button pButton severity="secondary" type="button" [disabled]="!prepared()" [text]="true" (click)="print()">Print prepared report</button>
                                    <button pButton severity="secondary" type="button" [disabled]="!prepared()" [text]="true" (click)="closePrint()">Close print</button>
                                </gantt-demo-control-row>
                                @if (printReview(); as review) {
                                    <fieldset class="grid min-w-0 gap-2">
                                        <legend>Print review · revision {{ review.source.snapshot.model.editRevision }}</legend>
                                        @for (loss of review.losses; track loss.id) {
                                            <label class="flex items-start gap-2">
                                                <p-checkbox [binary]="true" [ariaLabel]="'Accept print loss: ' + loss.message" [disabled]="loss.disposition === 'blocked'" [ngModel]="printAccepted().includes(loss.id)" (ngModelChange)="acceptPrintLoss(loss.id, $event)" />
                                                <span>{{ loss.message }}</span>
                                            </label>
                                        }
                                        <button pButton type="button" class="justify-self-start" [disabled]="!canPreparePrint()" (click)="prepare(true)">Prepare reviewed print</button>
                                    </fieldset>
                                }
                            </div>
                        </gantt-demo-disclosure>
                        <gantt-demo-scale [(scale)]="layout.scale" />
                    </gantt-demo-control-row>
                </p-gantt-toolbar>
                <p-gantt-workspace style="max-height: 27rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="64" /></p-gantt-workspace>
`;

/** Closing half of the shared template: the status line and the closing tags. */
export const outputFooter = `
                <gantt-demo-status>{{ message() }}<p-gantt-diagnostics /></gantt-demo-status>
            </p-gantt-root>
        </div>
    `;

/**
 * The report plan behind the visual output, print and portable content demos: a 41-task delivery plan with a Team column, a font supplied by the reader, the report, scope and view choices
 * and the artifact or prepared print the application owns.
 */
@Directive()
export class OutputPlan {
    readonly formatLabelId = `gantt-output-format-${++outputIds}`;
    readonly store = openStore();
    readonly root = viewChild.required(GanttRoot);
    readonly formats = (['svg', 'png', 'jpeg', 'pdf'] as const).map((value) => ({ value, label: value.toUpperCase() }));
    readonly reports: readonly Report[] = ['schedule', 'resources', 'assignments'];
    readonly scopes: readonly ScopeKind[] = ['project', 'filtered', 'selection', 'viewport', 'range'];
    readonly format = signal<Format>('svg');
    readonly report = signal<Report>('schedule');
    readonly scope = signal<Scope | undefined>(undefined);
    readonly selection = signal<readonly GanttTaskRef[]>([]);
    readonly scopeOptions = computed(() =>
        this.scopes.map((value) => ({
            value,
            label: value === 'selection' && !this.selection().length ? 'selection · select a task first' : value,
            disabled: value === 'selection' && !this.selection().length
        }))
    );
    readonly rtl = signal(false);
    readonly reverse = signal(false);
    readonly collapsed = computed(() => this.expanded().length === 0);
    readonly font = signal<Uint8Array | null>(null);
    readonly baselineIds = signal<readonly string[]>([]);
    readonly prepared = signal<GanttPreparedPrint | null>(null);
    readonly message = signal('Select a local font to create output.');
    readonly expanded = signal<readonly GanttTaskRef[]>([{ projectId, taskId: 'release' }]);
    readonly columns: readonly GanttColumn[] = [
        { id: 'name', header: 'Task', width: 240, value: { kind: 'builtin', field: 'name' } },
        { id: 'team', header: 'Team', width: 160, value: { kind: 'custom', fieldId: 'team' } }
    ];
    readonly projection = signal<GanttProjection>({ sort: [], groupBy: [], columns: [], search: '' });
    /** Portable providers bound to the report; a demo overrides this to supply its own. */
    protected readonly portableContent: Pick<GanttExportOptions, 'content' | 'representations' | 'resourceRepresentations'> = {};
    readonly options = computed<GanttExportOptions>(() => ({
        format: this.format(),
        report: this.report(),
        scope: this.scope(),
        zone: 'UTC',
        rowHeight: 44,
        direction: this.rtl() ? 'rtl' : 'ltr',
        timeDirection: this.reverse() ? 'reverse' : 'forward',
        baselines: this.baselineIds(),
        fonts: this.font() ? [{ id: 'report', family: 'Application report font', weight: 400, style: 'normal', embedding: 'permitted', bytes: this.font()! }] : [],
        ...this.portableContent
    }));
    readonly artifactCapture = signal<{ artifact: GanttArtifact; options: GanttExportOptions } | null>(null);
    readonly artifact = computed(() => {
        const capture = this.artifactCapture();

        return capture?.options === this.options() ? capture.artifact : null;
    });
    readonly printReviewCapture = signal<PrintReview | null>(null);
    readonly printReview = computed(() => {
        const capture = this.printReviewCapture();

        return capture?.options === this.options() ? capture : null;
    });
    readonly printAccepted = signal<readonly string[]>([]);
    readonly canPreparePrint = computed(() => this.printReview()?.losses.every((loss) => loss.disposition !== 'blocked' && this.printAccepted().includes(loss.id)) ?? false);
    private readonly removedSelectedBaselines = new Set<string>();
    private printController: AbortController | null = null;
    private printRequest = 0;
    private fontRequest = 0;
    private active = true;

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.active = false;
            this.closePrint();
        });
    }

    async loadFont(file: File): Promise<void> {
        const request = ++this.fontRequest;

        this.font.set(null);
        this.artifactCapture.set(null);

        try {
            const bytes = new Uint8Array(await file.arrayBuffer());

            if (!this.active || request !== this.fontRequest) return;

            this.font.set(bytes);
            this.message.set(`Using ${file.name} with your embedding permission.`);
        } catch {
            if (this.active && request === this.fontRequest) this.message.set('The report font could not be read.');
        }
    }

    acceptCommit(commit: GanttCommit): void {
        this.artifactCapture.set(null);

        const removedTasks = commit.authored.records.filter((record) => record.collection === 'tasks' && record.after === null);
        const withoutRemoved = (refs: readonly GanttTaskRef[]) => refs.filter((ref) => !removedTasks.some(({ key }) => key.kind === 'entity' && key.projectId === ref.projectId && key.id === ref.taskId));

        if (removedTasks.length) {
            this.expanded.update(withoutRemoved);
            this.selection.update(withoutRemoved);
        }

        const baselines = commit.authored.records.filter((record) => record.collection === 'baselines');
        const removed = new Set(baselines.filter((record) => record.after === null).map(({ key }) => ('id' in key ? key.id : '')));
        const restored = baselines.filter((record) => record.before === null).map(({ key }) => ('id' in key ? key.id : ''));

        if (removed.size)
            this.baselineIds.update((ids) =>
                ids.filter((id) => {
                    if (!removed.has(id)) return true;

                    this.removedSelectedBaselines.add(id);

                    return false;
                })
            );

        const reselect = restored.filter((id) => this.removedSelectedBaselines.delete(id));

        if (reselect.length) this.baselineIds.update((ids) => [...ids, ...reselect.filter((id) => !ids.includes(id))]);
    }

    toggleExpanded(): void {
        this.expanded.set(
            this.collapsed()
                ? this.store
                      .getSnapshot()
                      .model.tasks.filter((task) => task.kind === 'summary')
                      .map((task) => ({ projectId: task.projectId, taskId: task.id }))
                : []
        );
    }

    chooseScope(kind: ScopeKind): void {
        const captured = this.root().getActions().captureExportContext();

        if (captured.ok === false) {
            this.message.set(captured.diagnostics.map(({ message }) => message).join(' '));

            return;
        }

        if (kind === 'selection' && !captured.value.selection.length) {
            this.message.set('Select a task in the chart, then choose selection scope.');

            return;
        }

        this.scope.set(
            kind === 'project'
                ? { kind, projectId }
                : kind === 'filtered'
                  ? { kind, projection: { ...this.projection(), filter: { kind: 'condition', columnId: 'team', operator: 'eq', value: 'Product' } } }
                  : kind === 'selection'
                    ? { kind, tasks: captured.value.selection }
                    : kind === 'viewport'
                      ? { kind, sessionSnapshot: captured.value.viewport }
                      : { kind, projectId, range: { start: '2026-11-16T00:00:00Z', end: '2026-11-23T00:00:00Z' } }
        );
    }

    async captureBaseline(): Promise<void> {
        const result = await this.root()
            .getActions()
            .execute([{ kind: 'capture-baseline', projectId, id: 'approved', name: 'Approved', at: '2026-11-17T09:00:00Z' }]);

        if (result.status === 'committed') this.baselineIds.set(['approved']);

        this.message.set(result.status);
    }

    receive(result: GanttResult<GanttArtifact>, options: GanttExportOptions): void {
        if (options !== this.options() || (result.ok && result.value.context.editRevision !== this.store.getVersionContext().editRevision)) return;

        this.artifactCapture.set(result.ok ? { artifact: result.value, options } : null);

        if (result.ok) this.message.set(`${result.value.filename}: ${result.value.bytes.length} bytes at revision ${result.value.context.editRevision}.`);
        else this.message.set(this.join(result.diagnostics));
    }

    acceptPrintLoss(id: string, selected: boolean): void {
        this.printAccepted.update((ids) => (selected ? [...ids, id] : ids.filter((value) => value !== id)));
    }

    async prepare(reviewed = false): Promise<void> {
        const review = reviewed ? this.printReview() : null;

        if (reviewed && (!review || !this.canPreparePrint())) return;

        const accepted = review ? this.printAccepted() : [];

        this.closePrint();

        const captured = review ? { ok: true as const, value: review.source } : this.root().getActions().captureExportContext();

        if (captured.ok === false) {
            this.message.set(this.join(captured.diagnostics));

            return;
        }

        const request = ++this.printRequest;
        const controller = new AbortController();

        this.printController = controller;

        const options = review?.options ?? this.options();
        const signal = options.signal ? AbortSignal.any([options.signal, controller.signal]) : controller.signal;

        if (!review) {
            const planned = await preflightGanttExport(captured.value.snapshot, { ...options, format: 'svg', signal }, captured.value);

            if (!this.active || request !== this.printRequest) return;

            if (planned.ok === false) {
                this.message.set(this.join(planned.diagnostics));

                return;
            }

            const losses = planned.value.losses.filter(({ disposition }) => disposition !== 'exact');

            if (losses.length) {
                this.printReviewCapture.set({ source: captured.value, options, losses });
                this.message.set('Review the print exclusions before preparing the report.');

                return;
            }
        }

        const result = await prepareGanttPrint(captured.value.snapshot, { ...options, acceptedLossIds: accepted, signal }, captured.value);

        if (!this.active || request !== this.printRequest) {
            if (result.ok) result.value.close();

            return;
        }

        if (result.ok) {
            this.prepared.set(result.value);
            this.message.set('Print prepared. Choose Print prepared report to open the dialog.');
        } else this.message.set(this.join(result.diagnostics));
    }

    print(): void {
        const result = this.prepared()?.print();

        if (result && result.ok === false) this.message.set(this.join(result.diagnostics));
    }

    closePrint(): void {
        this.printRequest++;
        this.printController?.abort();
        this.printController = null;
        this.prepared()?.close();
        this.prepared.set(null);
        this.printReviewCapture.set(null);
        this.printAccepted.set([]);
    }

    download(): void {
        downloadArtifact(this.artifact());
    }

    private join(diagnostics: readonly GanttDiagnostic[]): string {
        return diagnostics.map(({ message }) => message).join(' ');
    }
}
