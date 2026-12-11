import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { InterchangeDemo } from '../../demos/reference-compatibility-interchange-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_f4e2e5,
    L_GanttDemoFile_4fb7ea,
    L_GanttDemoIdentityMappings_efc4b7,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab,
    L_id_ed1189
} from '../features-d1-listings';

@Component({
    selector: 'gantt-reference-compatibility-interchange-profiles-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, InterchangeDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                MSPDI uses <i>mspdi-project-2007-plus-1</i>, an explicit source zone, and project-local dates. The published 2007 namespace is <i>http://schemas.microsoft.com/project/2007</i>. Later manual and inactive mappings are disclosed
                separately. MPP remains deferred. <a [routerLink]="'/gantt/features/data-export/interchange'" class="doc-link">Interchange</a> describes loss review and supported mappings.
            </p>
            <p>
                XLSX uses <i>primeui-gantt-data-1</i> and its 21 declared data sheets. CSV uses an explicit native table and typed column mapping. These formats export data. Visual spreadsheet rendering is outside that profile. Nonexact losses
                require explicit review, and blocked losses cannot be waived.
            </p>
            <p>Choose <strong>Preview import</strong> to see what the supplied Project XML would import. The accepted plan stays in place while you review the candidate.</p>
        </app-docsectiontext>
        <div class="card">
            <interchange-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">InterchangeDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttReferenceCompatibilityInterchangeProfilesDoc {
    readonly demoMain: Code = {
        typescript: `import { NgTemplateOutlet } from '@angular/common';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { createId } from '@/doc/gantt/shared/id';
import { GanttDemoFile } from '@/doc/gantt/shared/GanttDemoFile';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoControlRow } from '@/doc/gantt/shared/GanttDemoControlRow';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoIdentityMappings } from '@/doc/gantt/shared/GanttDemoIdentityMappings';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ChangeDetectionStrategy, Component, DestroyRef, Injector, afterNextRender, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import {
    createGanttModel,
    createGanttStore,
    exportGanttCsv,
    importGanttCsv,
    type GanttArtifact,
    type GanttDiagnostic,
    type GanttImportCandidate,
    type GanttModel,
    type GanttReadonly,
    type GanttResult,
    type GanttStore,
    type GanttTaskRef,
    type GanttVersionContext
} from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { exportGanttMspdi, importGanttMspdi } from '@openng/optimus-ui/gantt';
import { exportGanttXlsx, importGanttXlsx } from '@openng/optimus-ui/gantt';

const sample = \`<Project xmlns="http://schemas.microsoft.com/project/2007">
<SaveVersion>12</SaveVersion><UID>delivery</UID><Name>Field delivery</Name><StartDate>2026-11-16T08:00:00</StartDate><CurrencyCode>USD</CurrencyCode><CalendarUID>1</CalendarUID><MinutesPerDay>480</MinutesPerDay><MinutesPerWeek>2400</MinutesPerWeek>
<Calendars><Calendar><UID>1</UID><Name>Site shifts</Name><WeekDays>
<WeekDay><DayType>2</DayType><DayWorking>1</DayWorking><WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>12:00:00</ToTime></WorkingTime><WorkingTime><FromTime>13:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes></WeekDay>
<WeekDay><DayType>3</DayType><DayWorking>1</DayWorking><WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes></WeekDay>
</WeekDays></Calendar></Calendars><Tasks>
<Task><UID>10</UID><Name>Delivery</Name><OutlineLevel>1</OutlineLevel><Summary>1</Summary></Task>
<Task><UID>11</UID><Name>Build on site</Name><OutlineLevel>2</OutlineLevel><Duration>PT8H</Duration><Work>PT8H</Work><ActualStart>2026-11-16T08:00:00</ActualStart><ActualDuration>PT2H</ActualDuration><ActualWork>PT2H</ActualWork><RemainingDuration>PT6H</RemainingDuration><RemainingWork>PT6H</RemainingWork><Baseline><Number>0</Number><Start>2026-11-16T08:00:00</Start><Finish>2026-11-16T17:00:00</Finish><Duration>PT8H</Duration><Work>PT8H</Work></Baseline></Task>
<Task><UID>12</UID><Name>Manual inspection</Name><OutlineLevel>2</OutlineLevel><Duration>PT1H</Duration><PredecessorLink><PredecessorUID>11</PredecessorUID><Type>1</Type><LinkLag>0</LinkLag><LagFormat>7</LagFormat></PredecessorLink><Manual>1</Manual><ManualStart>2026-11-17T08:00:00</ManualStart><ManualFinish>2026-11-17T09:00:00</ManualFinish><ManualDuration>PT1H</ManualDuration></Task>
</Tasks><Resources><Resource><UID>20</UID><Name>Site team</Name><Type>1</Type><MaxUnits>1</MaxUnits><CalendarUID>1</CalendarUID></Resource></Resources>
<Assignments><Assignment><UID>30</UID><TaskUID>11</TaskUID><ResourceUID>20</ResourceUID><ActualWork>PT2H</ActualWork><RemainingWork>PT6H</RemainingWork><Units>1</Units><Work>PT8H</Work><Baseline><Number>0</Number><Work>PT8H</Work></Baseline><TimephasedData><Type>2</Type><UID>1</UID><Start>2026-11-16T08:00:00</Start><Finish>2026-11-16T10:00:00</Finish><Unit>0</Unit><Value>PT2H</Value></TimephasedData></Assignment></Assignments></Project>\`;

function take<T>(result: GanttResult<T>): T {
    if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join('\\n'));

    return result.value;
}

const initial = take(
    createGanttModel({
        id: 'interchange-plan',
        projects: [{ id: 'delivery', name: 'Field delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
        tasks: [
            { id: 'survey', name: 'Survey loading area', duration: { value: 4, unit: 'hour' } },
            { id: 'materials', name: 'Inventory materials', duration: { value: 6, unit: 'hour' } },
            { id: 'staging', name: 'Stage equipment', duration: { value: 16, unit: 'hour' } }
        ],
        dependencies: [
            {
                id: 'survey-staging',
                projectId: 'delivery',
                from: { projectId: 'delivery', taskId: 'survey' },
                to: { projectId: 'delivery', taskId: 'staging' },
                type: 'FS',
                lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
            }
        ]
    })
);
const create = (model: GanttReadonly<GanttModel>) => take(createGanttStore(model, { calculation: { kind: 'project', projectId: model.projects[0].id } }));

type Format = 'mspdi' | 'xlsx' | 'csv';
type Loss = GanttImportCandidate['losses'][number];
type ExportReview = { model: GanttReadonly<GanttModel>; format: Format; zone: string };

@Component({
    selector: 'interchange-demo',
    imports: [
        NgTemplateOutlet,
        GanttDemoDisclosure,
        GanttDemoFile,
        GanttDemoStatus,
        GanttDemoControlRow,
        GanttDemoControls,
        GanttDemoScale,
        GanttDemoIdentityMappings,
        ScenarioLayout,
        FormsModule,
        ButtonModule,
        CheckboxModule,
        InputTextModule,
        SelectModule,
        TextareaModule,
        GanttModule
    ],
    standalone: true,
    template: \`<div class="min-w-0">
        <section class="grid min-w-0 gap-4 p-4">
            <p>Preview a file, review its mappings and losses, then apply it as one undoable replacement. Open as new document starts a separate history.</p>
            <gantt-demo-control-row role="group" aria-label="Import and export">
                <label class="min-w-0 flex-[1_1_12rem]" for="interchange-format"
                    >Format<p-select class="w-full" inputId="interchange-format" appendTo="body" [options]="formats" optionLabel="label" optionValue="value" [disabled]="busy()" [ngModel]="format()" (ngModelChange)="changeFormat($event)"
                /></label>
                <button #previewButton pButton severity="secondary" type="button" (click)="previewImport(previewDetails)" [disabled]="busy()" [outlined]="true">Preview import</button>
                <button pButton type="button" (click)="createExport(exportDetails)" [disabled]="busy()">Create export</button>
                <gantt-demo-disclosure label="Import options">
                    <div class="grid min-w-0 gap-3">
                        <label class="grid gap-1" for="interchange-zone"
                            >Project source zone<input pInputText class="w-full min-w-0" id="interchange-zone" [disabled]="busy()" [ngModel]="zone()" (ngModelChange)="zone.set($event); clearReview()"
                        /></label>
                        <label class="grid gap-1" for="interchange-source"
                            >Source identity<input pInputText class="w-full min-w-0" id="interchange-source" [disabled]="busy()" [ngModel]="sourceId()" (ngModelChange)="sourceId.set($event); clearReview()"
                        /></label>
                        <gantt-demo-control-row role="group" aria-label="Import source">
                            <gantt-demo-file accept=".xml,.xlsx,.csv" (selected)="readFile($event)" [disabled]="busy()" />
                            <button pButton severity="secondary" type="button" (click)="loadSample()" [disabled]="busy() || format() === 'xlsx'" [outlined]="true">Load sample</button>
                        </gantt-demo-control-row>
                        @if (format() !== 'xlsx') {
                            <label class="grid gap-1" for="interchange-source-text"
                                >{{ format() === 'mspdi' ? 'Project XML' : 'CSV records'
                                }}<textarea pTextarea id="interchange-source-text" [disabled]="busy()" rows="4" class="w-full min-w-0 font-mono text-sm" [ngModel]="source()" (ngModelChange)="source.set($event); clearReview()"></textarea>
                            </label>
                        } @else {
                            <p>Choose a local XLSX workbook.</p>
                        }
                        @if (format() === 'csv') {
                            <p>Task columns: ID, Name and Hours. Use a comma delimiter and a header row.</p>
                        }
                        <div class="flex min-w-0 items-start gap-2">
                            <p-checkbox inputId="interchange-map" [disabled]="busy()" [binary]="true" [ngModel]="mapCurrent()" (ngModelChange)="mapCurrent.set($event); clearReview()" />
                            <label for="interchange-map">Map into current document and project</label>
                        </div>
                        <gantt-demo-control-row role="group" aria-label="Plan actions">
                            <button pButton type="button" severity="secondary" (click)="undo()" [disabled]="busy() || !snapshot().canUndo" [outlined]="true">Undo</button>
                            <button pButton type="button" severity="secondary" (click)="cancel()" [disabled]="!busy() && !exportReview() && !candidate()" [outlined]="true">Cancel</button>
                        </gantt-demo-control-row>
                    </div>
                </gantt-demo-disclosure>
                <gantt-demo-disclosure #previewDetails label="Review import preview" closeLabel="Close" [disabled]="!candidate()">
                    <ng-template #panelContent>
                        @if (candidate(); as candidate) {
                            <p data-testid="import-counts">
                                Preview: {{ candidate.model.tasks.length }} {{ candidate.model.tasks.length === 1 ? 'task' : 'tasks' }}, {{ candidate.model.resources.length }} resources, {{ candidate.model.assignments.length }} assignments,
                                {{ candidate.model.baselines.length }} baselines. Current document still has {{ snapshot().model.tasks.length }} {{ snapshot().model.tasks.length === 1 ? 'task' : 'tasks' }}.
                            </p>
                            <gantt-demo-identity-mappings class="my-4" [mappings]="candidate.idMap" />
                            <ng-container [ngTemplateOutlet]="conversionReview" />
                            <gantt-demo-control-row role="group" aria-label="Accept import">
                                <button pButton severity="secondary" type="button" (click)="acceptPreview(previewDetails, previewButton)" [disabled]="busy() || !reviewed() || !mapCurrent()" [outlined]="true">Apply replacement</button>
                                <button pButton type="button" severity="secondary" (click)="acceptPreview(previewDetails, previewButton)" [disabled]="busy() || !reviewed() || mapCurrent()" [outlined]="true">Open as new document</button>
                            </gantt-demo-control-row>
                        }
                    </ng-template>
                </gantt-demo-disclosure>
                <gantt-demo-disclosure #exportDetails label="Review export" [disabled]="!download() && !exportReview() && !busy()">
                    <ng-template #panelContent>
                        @if (exportReview()) {
                            <ng-container [ngTemplateOutlet]="conversionReview" />
                        }
                        <gantt-demo-control-row role="group" aria-label="Export actions">
                            <button pButton type="button" (click)="exportData()" [disabled]="busy() || !exportReview() || !reviewed()">Create reviewed export</button>
                            <button pButton type="button" severity="secondary" (click)="cancel()" [disabled]="!busy() && !exportReview()" [outlined]="true">Cancel</button>
                        </gantt-demo-control-row>
                        @if (download(); as download) {
                            <gantt-demo-control-row role="group" aria-label="Exported file">
                                <a pButton severity="secondary" [outlined]="true" [href]="download.url" [download]="download.filename" class="break-all">Download {{ download.filename }}</a>
                                <button pButton type="button" severity="secondary" (click)="exportDetails.close(); previewRoundTrip(previewDetails)" [disabled]="busy()" [outlined]="true">Preview round trip</button>
                            </gantt-demo-control-row>
                        }
                        @if (artifact(); as output) {
                            <p>{{ output.bytes.length }} bytes · captured revision {{ output.context.editRevision }}. {{ format() === 'xlsx' ? '21 data sheets, including empty tables.' : '' }}</p>
                            @if (!exportReview() && output.losses.length) {
                                <ul aria-label="Exported artifact losses">
                                    @for (entry of output.losses; track entry.id) {
                                        <li>
                                            <strong>{{ entry.disposition }}</strong> · {{ entry.message }}
                                        </li>
                                    }
                                </ul>
                            }
                        }
                    </ng-template>
                </gantt-demo-disclosure>
            </gantt-demo-control-row>
            <ng-template #conversionReview>
                @if (losses().length) {
                    <fieldset class="grid gap-3 rounded border border-surface-300 p-4 dark:border-surface-700">
                        <legend>Review each conversion or omission</legend>
                        @for (entry of losses(); track entry.id; let i = $index) {
                            <div class="flex items-start gap-3">
                                <p-checkbox [inputId]="'interchange-loss-' + i" [binary]="true" [disabled]="busy() || entry.disposition === 'blocked'" [ngModel]="accepted().includes(entry.id)" (ngModelChange)="accept(entry.id, $event)" /><label
                                    [for]="'interchange-loss-' + i"
                                    ><strong>{{ entry.disposition }}</strong> · {{ entry.message }}<span class="mt-1 block break-all text-xs text-muted-color">{{ entry.path }}</span></label
                                >
                            </div>
                        }
                    </fieldset>
                }
            </ng-template>
        </section>
        <gantt-demo-status data-testid="interchange-status">
            {{ status() }} {{ progress() }}
            @if (diagnostics().length) {
                <ul role="alert">
                    @for (entry of diagnostics(); track $index) {
                        <li>{{ entry.message }}</li>
                    }
                </ul>
            }
        </gantt-demo-status>

        <gantt-demo-controls label="Timeline"><gantt-demo-scale [(scale)]="layout.scale" /></gantt-demo-controls>
        <p-gantt-root scenarioLayout #layout="scenarioLayout" [expanded]="expanded()" (expandedChange)="expanded.set($event ?? [])" [store]="store()" [projectId]="snapshot().model.projects[0].id" style="height: auto" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="max-height: 20rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="144" /></p-gantt-workspace
            ><gantt-demo-status
                >Accepted plan: {{ snapshot().model.tasks.length }} {{ snapshot().model.tasks.length === 1 ? 'task' : 'tasks' }} · {{ snapshot().model.assignments.length }} assignments · revision
                {{ snapshot().model.editRevision }}.<p-gantt-diagnostics
            /></gantt-demo-status>
        </p-gantt-root>
    </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterchangeDemo {
    protected async previewImport(panel: GanttDemoDisclosure): Promise<void> {
        await this.preview();
        if (this.candidate()) panel.open();
    }

    protected async previewRoundTrip(panel: GanttDemoDisclosure): Promise<void> {
        await this.roundTrip();
        if (this.candidate()) panel.open();
    }

    protected async acceptPreview(panel: GanttDemoDisclosure, previewButton: HTMLButtonElement): Promise<void> {
        if (this.mapCurrent()) await this.apply();
        else this.openDocument();

        if (this.candidate()) return;

        panel.close();
        previewButton.focus({ preventScroll: true });
    }

    protected async createExport(panel: GanttDemoDisclosure): Promise<void> {
        await this.exportData();
        if (this.download() || this.exportReview()) panel.open();
    }

    readonly formats = [
        { label: 'Microsoft Project XML', value: 'mspdi' },
        { label: 'XLSX data workbook', value: 'xlsx' },
        { label: 'CSV tasks', value: 'csv' }
    ];
    readonly format = signal<Format>('mspdi');
    readonly zone = signal('UTC');
    readonly sourceId = signal('site-delivery');
    readonly source = signal(sample);
    readonly fileName = signal('');
    readonly mapCurrent = signal(true);
    readonly store = signal<GanttStore>(create(initial));
    readonly snapshot = signal(this.store().getSnapshot());
    private readonly injector = inject(Injector);
    readonly expanded = signal<readonly GanttTaskRef[]>([]);
    readonly candidate = signal<GanttImportCandidate | null>(null);
    readonly artifact = signal<GanttArtifact | null>(null);
    readonly losses = signal<readonly Loss[]>([]);
    readonly accepted = signal<readonly string[]>([]);
    readonly diagnostics = signal<readonly GanttDiagnostic[]>([]);
    readonly status = signal('Current plan is unchanged.');
    readonly busy = signal(false);
    readonly progress = signal('');
    readonly download = signal<{ url: string; filename: string } | null>(null);
    protected readonly exportReview = signal<ExportReview | null>(null);
    private bytes: Uint8Array | null = null;
    private controller: AbortController | null = null;
    private base: GanttVersionContext | null = null;
    private artifactFormat: Format = 'mspdi';
    private readonly csvColumns = [
        { source: 'ID', field: 'id', type: 'text' as const },
        { source: 'Name', field: 'name', type: 'text' as const },
        { source: 'Hours', field: 'duration', type: 'quantity' as const, unit: 'hour' as const }
    ];
    constructor() {
        effect((cleanup) => {
            const owner = this.store();

            this.snapshot.set(owner.getSnapshot());
            const unsubscribe = owner.subscribe(() => {
                const snapshot = owner.getSnapshot();
                const expanded = this.expanded().filter((ref) => snapshot.model.tasks.some((task) => task.projectId === ref.projectId && task.id === ref.taskId));

                if (expanded.length !== this.expanded().length) this.expanded.set(expanded);

                const review = this.exportReview();

                if (review && review.model !== snapshot.model) {
                    this.clearReview();
                    this.status.set('The plan changed. Choose Create export to review the current plan.');
                }

                this.snapshot.set(snapshot);
            });

            cleanup(unsubscribe);
        });
        inject(DestroyRef).onDestroy(() => {
            this.controller?.abort();
            this.store().dispose();
            this.releaseDownload();
        });
    }
    reviewed(): boolean {
        return this.losses().every((entry) => entry.disposition === 'exact' || (entry.disposition !== 'blocked' && this.accepted().includes(entry.id)));
    }
    accept(id: string, selected: boolean): void {
        this.accepted.update((values) => (selected ? [...values.filter((entry) => entry !== id), id] : values.filter((entry) => entry !== id)));
    }
    clearReview(): void {
        this.exportReview.set(null);
        this.candidate.set(null);
        this.losses.set([]);
        this.accepted.set([]);
        this.diagnostics.set([]);
        this.base = null;
    }
    changeFormat(value: Format): void {
        if (this.busy() || this.exportReview()) this.cancel();
        else this.clearReview();

        this.format.set(value);
        this.bytes = null;
        this.fileName.set('');
        this.releaseDownload();
    }
    loadSample(): void {
        this.bytes = null;
        this.source.set(this.format() === 'csv' ? 'ID,Name,Hours\\r\\na,Imported task,4\\r\\nb,"Review, then deliver",2\\r\\n' : sample);
        this.clearReview();
    }
    async readFile(file: File): Promise<void> {
        if (!file) return;

        this.clearReview();
        this.bytes = null;
        this.fileName.set(file.name);

        if (file.size > 64 * 1024 * 1024) {
            this.status.set('This file exceeds the 64 MiB source limit. Use a smaller file or explicit limits in your application.');

            return;
        }

        try {
            this.bytes = new Uint8Array(await file.arrayBuffer());
            if (this.format() !== 'xlsx') this.source.set(new TextDecoder('utf-8', { fatal: true }).decode(this.bytes));

            this.status.set('File loaded. Preview before applying.');
        } catch {
            this.bytes = null;
            this.source.set('');
            this.status.set('The file could not be read as valid UTF-8. The current plan is unchanged.');
        }
    }

    cancel(): void {
        this.controller?.abort();
        this.clearReview();
        this.status.set('Review cancelled. The current plan is unchanged.');
    }
    private start(): AbortSignal {
        this.controller = new AbortController();
        this.busy.set(true);
        this.diagnostics.set([]);
        this.progress.set('Reading detached data');

        return this.controller.signal;
    }
    private report(entries: readonly GanttDiagnostic[]): void {
        this.diagnostics.set(entries);
        this.status.set('Review did not change the current document.');
    }
    async preview(): Promise<void> {
        if (this.busy()) return;

        this.clearReview();
        const signal = this.start(),
            base = this.store().getVersionContext();

        try {
            const source = this.format() === 'xlsx' ? this.bytes : new TextEncoder().encode(this.source());

            if (!source) {
                this.status.set('Choose an XLSX data workbook first.');

                return;
            }

            const common = { signal, onProgress: (event: { stage: string; completed: number }) => this.progress.set(event.stage) };
            let result: GanttResult<GanttImportCandidate>;

            if (this.format() === 'mspdi') {
                const options = { ...common, profile: 'mspdi-project-2007-plus-1' as const, sourceZone: this.zone(), sourceId: this.sourceId(), datePolicy: 'project-local' as const };

                result = await importGanttMspdi(source, options);

                if (result.ok && this.mapCurrent()) {
                    const project = result.value.idMap.find((entry) => entry.entity === 'project');
                    const existing = this.snapshot().model.externalIds;
                    const externalIds = project
                        ? [...existing.filter((entry) => !(entry.system === project.system && entry.fileId === project.fileId && entry.entity === 'project')), { ...project, localId: this.snapshot().model.projects[0].id }]
                        : existing;

                    result = await importGanttMspdi(source, { ...options, target: { documentId: base.documentId, externalIds } });
                }
            } else if (this.format() === 'xlsx') result = await importGanttXlsx(source, { ...common, profile: 'primeui-gantt-data-1' });
            else result = await importGanttCsv(this.source(), { model: this.snapshot().model, columns: this.csvColumns }, { ...common, table: 'tasks', formulaPolicy: 'escape' });

            if (signal.aborted) return;

            if (!result.ok) {
                this.report(result.diagnostics);

                return;
            }

            this.base = base;
            this.candidate.set(result.value);
            this.losses.set(result.value.losses);
            this.status.set('Preview ready. Review losses before applying.');
        } finally {
            this.controller = null;
            this.busy.set(false);
            this.progress.set('');
        }
    }
    async apply(): Promise<void> {
        const candidate = this.candidate();

        if (!candidate || !this.base || !this.reviewed()) return;

        const commands = candidate.toCommands({ acceptedLossIds: this.accepted() });

        if (!commands.ok) {
            this.report(commands.diagnostics);

            return;
        }

        const result = await this.store().transact({ id: createId(), base: this.base, origin: { kind: 'import' }, commands: commands.value, calculationPolicy: 'allow-conflicted' });

        this.diagnostics.set(result.diagnostics);
        this.status.set(result.status === 'committed' ? 'Replacement committed as one undoable operation.' : \`Replacement \${result.status}; current document retained.\`);

        if (result.status === 'committed') {
            this.expanded.set(
                this.store()
                    .getSnapshot()
                    .model.tasks.filter((task) => task.kind === 'summary')
                    .map((task) => ({ projectId: task.projectId, taskId: task.id }))
            );
            this.clearReview();
        }
    }
    openDocument(): void {
        const candidate = this.candidate();

        if (!candidate || !this.reviewed()) return;

        const reviewed = candidate.toCommands({ acceptedLossIds: this.accepted() });

        if (!reviewed.ok) {
            this.report(reviewed.diagnostics);

            return;
        }

        const next = create(candidate.model);
        const previous = this.store();

        this.expanded.set(
            next
                .getSnapshot()
                .model.tasks.filter((task) => task.kind === 'summary')
                .map((task) => ({ projectId: task.projectId, taskId: task.id }))
        );
        this.store.set(next);
        afterNextRender(() => previous.dispose(), { injector: this.injector, manualCleanup: true });
        this.clearReview();
        this.status.set('Opened a new document with a separate history.');
    }
    async undo(): Promise<void> {
        const result = await this.store().undo({ id: createId() });

        this.diagnostics.set(result.diagnostics);
        this.status.set(\`Undo \${result.status}.\`);
        this.clearReview();
    }
    async exportData(): Promise<void> {
        if (this.busy()) return;

        const snapshot = this.store().getSnapshot();
        const format = this.format();
        const zone = this.zone();
        const review = this.exportReview();

        if (review?.model !== snapshot.model || review.format !== format || review.zone !== zone) this.clearReview();

        const acceptedLossIds = this.accepted();
        const signal = this.start();

        try {
            const result =
                format === 'mspdi'
                    ? await exportGanttMspdi(snapshot, {
                          profile: 'mspdi-project-2007-plus-1',
                          sourceZone: zone,
                          datePolicy: 'project-local',
                          baselineSlots: snapshot.model.baselines.map((entry, slot) => ({ baselineId: entry.id, slot })),
                          acceptedLossIds,
                          signal
                      })
                    : format === 'xlsx'
                      ? await exportGanttXlsx(snapshot, { acceptedLossIds, signal })
                      : await exportGanttCsv(snapshot, { table: 'tasks', columns: this.csvColumns, acceptedLossIds, signal });

            if (signal.aborted) return;

            if (!result.ok) {
                const pending: Loss[] = result.diagnostics
                    .filter((entry) => entry.code === 'loss-review-required')
                    .map((entry) => ({ id: entry.recoveries[0].id, path: entry.path ?? '$', entities: [], disposition: entry.recoveries[0].id.split(':')[0] as Loss['disposition'], message: entry.recoveries[0].label }));

                if (pending.length && snapshot.model === this.store().getSnapshot().model) {
                    this.exportReview.set({ model: snapshot.model, format, zone });
                    this.losses.update((values) => [...values.filter((entry) => !pending.some((item) => item.id === entry.id)), ...pending]);
                    this.status.set('Review the export losses, then choose Create export again.');
                } else {
                    this.clearReview();
                    this.report(result.diagnostics);
                }

                return;
            }

            this.clearReview();
            this.releaseDownload();
            this.artifact.set(result.value);
            this.artifactFormat = format;
            this.download.set({ url: URL.createObjectURL(new Blob([result.value.bytes as Uint8Array<ArrayBuffer>], { type: result.value.mediaType })), filename: result.value.filename });
            this.status.set('Artifact ready. Download and round-trip preview are explicit actions.');
        } finally {
            this.controller = null;
            this.busy.set(false);
            this.progress.set('');
        }
    }
    async roundTrip(): Promise<void> {
        const artifact = this.artifact();

        if (!artifact) return;

        this.format.set(this.artifactFormat);
        this.bytes = artifact.bytes;
        if (this.artifactFormat !== 'xlsx') this.source.set(new TextDecoder().decode(this.bytes));

        await this.preview();
    }
    private releaseDownload(): void {
        const download = this.download();

        if (download) URL.revokeObjectURL(download.url);

        this.download.set(null);
        this.artifact.set(null);
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_f4e2e5 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'id.ts', code: { typescript: L_id_ed1189 } },
        { name: 'GanttDemoFile.ts', code: { typescript: L_GanttDemoFile_4fb7ea } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoIdentityMappings.ts', code: { typescript: L_GanttDemoIdentityMappings_efc4b7 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
