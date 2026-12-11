import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { PrivateReportingDemo } from '../../demos/examples-private-reporting-private-reporting-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_f4e2e5,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoFile_4fb7ea,
    L_GanttDemoIdentityMappings_efc4b7,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab,
    L_downloadArtifact_abef41,
    L_id_ed1189
} from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-private-reporting-preserve-the-native-document-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PrivateReportingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open <strong>Plan history</strong>. Choose <strong>Capture native JSON</strong>, then <strong>Review native reload</strong>. The candidate retains the recorded cost readiness field. That field is stored data; it does not enable cost
                calculations. Applying the reviewed replacement uses one history operation.
            </p>
        </app-docsectiontext>
        <div class="card">
            <private-reporting-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">PrivateReportingDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesPrivateReportingPreserveTheNativeDocumentDoc {
    readonly demoMain: Code = {
        typescript: `import { createId } from '@/doc/gantt/shared/id';
import { downloadArtifact } from '@/doc/gantt/shared/downloadArtifact';
import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoFile } from '@/doc/gantt/shared/GanttDemoFile';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoAction, GanttDemoCheck, GanttDemoChoice, GanttDemoWorkflowScale } from '@/doc/gantt/shared/GanttWorkflowControls';
import { GanttDemoIdentityMappings } from '@/doc/gantt/shared/GanttDemoIdentityMappings';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import {
    GanttRoot,
    createGanttModel,
    injectGanttStore,
    serializeGanttModel,
    deserializeGanttModel,
    type GanttArtifact,
    type GanttImportCandidate,
    type GanttModel,
    type GanttReadonly,
    type GanttResult,
    type GanttTaskRef,
    type GanttVersionContext
} from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { importGanttMspdi, exportGanttMspdi } from '@openng/optimus-ui/gantt';
import { importGanttXlsx, exportGanttXlsx } from '@openng/optimus-ui/gantt';
import { type GanttExportOptions } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';
import { engineeringDeliveryModel } from '@/doc/gantt/shared/EngineeringDeliveryModel';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

const inspectionSites = ['Lisbon', 'Porto', 'Madrid', 'Seville', 'Lyon', 'Milan', 'Munich', 'Vienna'];
const inspectionChecks = ['tills', 'printers', 'network', 'backup power', 'scanners'];

const created = createGanttModel({
    ...engineeringDeliveryModel,
    id: 'private-reporting',
    currency: { currency: 'EUR', fractionDigits: 2, rounding: 'half-even', roundAt: 'total' },
    tasks: [
        ...engineeringDeliveryModel.tasks,
        ...Array.from({ length: 40 }, (_, index) => ({
            id: \`field-\${index}\`,
            projectId: 'delivery',
            parentId: 'level-4',
            name: \`\${inspectionSites[Math.floor(index / inspectionChecks.length)]} \${inspectionChecks[index % inspectionChecks.length]}\`,
            duration: { value: 2, unit: 'hour' as const },
            data: { 'report:team': index % 2 ? 'Product' : 'Engineering' }
        }))
    ],
    customFields: [{ id: 'team', namespace: 'report', name: 'team', owner: 'task', valueType: 'text', required: false }],
    resources: [{ id: 'crew', scope: { kind: 'document' }, kind: 'work', name: 'Inspection crew', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } }],
    assignments: Array.from({ length: 40 }, (_, index) => ({
        id: \`field-crew-\${index}\`,
        projectId: 'delivery',
        task: { projectId: 'delivery', taskId: \`field-\${index}\` },
        resource: { scope: 'document' as const, resourceId: 'crew' },
        kind: 'work' as const,
        units: '1',
        contour: { kind: 'flat' as const },
        participation: 'driving' as const
    })),
    costs: [{ id: 'recorded-cost', owner: { kind: 'project', projectId: 'delivery' }, fixed: { value: { amount: '1200', currency: 'EUR' }, accrual: 'start' }, series: [] }]
});

if (!created.ok) throw new Error(created.diagnostics.map((issue) => issue.message).join('\\n'));

const model = created.value;

type Losses = GanttImportCandidate['losses'];
type Review =
    | { kind: 'import'; candidate: GanttImportCandidate; base: GanttVersionContext }
    | { kind: 'native'; model: GanttReadonly<GanttModel>; base: GanttVersionContext }
    | { kind: 'export'; model: GanttReadonly<GanttModel>; format: 'mspdi' | 'xlsx'; losses: Losses };

@Component({
    selector: 'private-reporting-demo',
    imports: [
        GanttDemoPlanToolbar,
        GanttDemoDisclosure,
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoFile,
        GanttDemoStatus,
        GanttDemoAction,
        GanttDemoCheck,
        GanttDemoChoice,
        GanttDemoWorkflowScale,
        GanttDemoIdentityMappings,
        ScenarioLayout,
        GanttModule,
        GanttUIModule
    ],
    standalone: true,
    template: \`<div class="grid min-w-0 grid-cols-1 gap-4">
        <section class="min-w-0">
            <p-gantt-root
                scenarioLayout
                #layout="scenarioLayout"
                [store]="store"
                projectId="delivery"
                [expanded]="expanded()"
                (expandedChange)="expanded.set($event ?? [])"
                [baselineIds]="baselineIds()"
                style="height: auto"
                [showDefaultDiagnostics]="false"
            >
                <p-gantt-toolbar label="Reporting plan">
                    <gantt-demo-plan-toolbar [workflow]="true">
                        <gantt-demo-workflow-scale workflowContext [(scale)]="layout.scale" />
                        <gantt-demo-disclosure workflowContext #interchange label="Data interchange"
                            ><div class="grid min-w-0 gap-3">
                                <label class="grid gap-1">Data format<gantt-demo-choice label="Data format" [options]="dataFormatOptions" [value]="dataFormat()" (valueChange)="changeFormat($event)" [disabled]="busy()" /></label
                                ><label class="grid min-w-0 max-w-full grid-cols-1 gap-1">Local Project XML or XLSX<gantt-demo-file [workflow]="true" accept=".xml,.xlsx" (selected)="readFile($event)" [disabled]="busy()" /></label
                                ><gantt-demo-action (press)="exportData()" [disabled]="busy()">Review / create data export</gantt-demo-action
                                ><gantt-demo-action [disabled]="!dataArtifact() || busy()" (press)="roundTrip()">Preview exported data</gantt-demo-action
                                ><gantt-demo-action [disabled]="!dataArtifact() || busy()" (press)="download(dataArtifact())">Download data export</gantt-demo-action
                                ><gantt-demo-action [disabled]="!busy()" (press)="cancel()">Cancel</gantt-demo-action>

                                <section class="grid min-w-0 justify-items-start gap-3">
                                    @if (review(); as current) {
                                        <h4>Review before applying</h4>
                                        @if (current.kind === 'import') {
                                            <p>
                                                {{ current.candidate.model.tasks.length }} {{ current.candidate.model.tasks.length === 1 ? 'task' : 'tasks' }} · {{ current.candidate.model.resources.length }} resources ·
                                                {{ current.candidate.model.assignments.length }} assignments
                                            </p>
                                            <gantt-demo-identity-mappings label="External identity mappings" [mappings]="current.candidate.idMap" />
                                        }
                                        @if (current.kind === 'native') {
                                            <p>
                                                Native candidate: {{ current.model.tasks.length }} {{ current.model.tasks.length === 1 ? 'task' : 'tasks' }}, {{ current.model.costs.length }} preserved cost record. Cost calculations remain deferred.
                                            </p>
                                        }
                                        @for (loss of losses(); track loss.id) {
                                            <gantt-demo-check [label]="loss.disposition + ': ' + loss.message" [checked]="accepted().includes(loss.id)" (checkedChange)="accept(loss.id, $event)" [disabled]="loss.disposition === 'blocked'" />
                                        }
                                        @if (current.kind !== 'export') {
                                            <gantt-demo-action [disabled]="!reviewed() || busy()" (press)="apply()">Apply reviewed replacement</gantt-demo-action>
                                        }
                                    }
                                </section>
                            </div></gantt-demo-disclosure
                        >
                        <gantt-toolbar-ui [commandIds]="['undo', 'redo', 'edit', 'view']" />

                        <gantt-demo-disclosure workflowActions label="Plan history">
                            <div class="gantt-workflow-group" role="group" aria-label="Plan history commands">
                                <gantt-demo-action (press)="saveNative()">Capture native JSON</gantt-demo-action>
                                <gantt-demo-action [disabled]="!native()" (press)="previewNative()">Review native reload</gantt-demo-action>
                                <gantt-demo-action (press)="captureBaselines()">Capture two baselines</gantt-demo-action>
                                <gantt-demo-action (press)="toggleExpanded()">{{ collapsed() ? 'Expand WBS' : 'Collapse WBS' }}</gantt-demo-action>
                            </div>
                        </gantt-demo-disclosure>
                        <gantt-demo-disclosure workflowActions label="Visual output">
                            <div class="grid min-w-0 justify-items-start gap-3">
                                <label class="grid min-w-0 gap-1">Local TrueType report font, with permission to embed<gantt-demo-file [workflow]="true" accept=".ttf,font/ttf" (selected)="readFont($event)" /></label>
                                <label class="grid gap-1">Visual output format<gantt-demo-choice label="Visual output format" [options]="visualFormatOptions" [(value)]="visualFormat" /></label>
                                <gantt-output-ui #output [options]="options()" (result)="receive($event, output.options())" />
                                <gantt-demo-action [disabled]="!visualArtifact()" (press)="download(visualArtifact())">Download visual output</gantt-demo-action>
                            </div>
                        </gantt-demo-disclosure>
                    </gantt-demo-plan-toolbar>
                </p-gantt-toolbar>
                <p-gantt-workspace style="height: 32rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="96" /></p-gantt-workspace>
                <p-gantt-resource-panel style="max-height: 24rem; flex: none" />
                <ng-container *pGanttCellDef="'name'; exportRepresentationId: 'report-name'; let cell"
                    ><strong class="block min-w-0 truncate" [title]="cell.task.name">{{ cell.task.name }}</strong></ng-container
                >
                <gantt-demo-editor-dialog #taskDialog>
                    <p-gantt-editor>
                        <ng-container *pGanttEditorDef="let editor">
                            <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                                <gantt-task-editor-ui />
                            </ng-template>
                        </ng-container>
                    </p-gantt-editor>
                </gantt-demo-editor-dialog>

                <gantt-demo-status>{{ message() }} {{ progress() }}<p-gantt-diagnostics /></gantt-demo-status
            ></p-gantt-root>
        </section>
    </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PrivateReportingDemo {
    readonly store = injectGanttStore(model, { calculation: { kind: 'project', projectId: 'delivery' } });
    readonly root = viewChild.required(GanttRoot);
    readonly interchange = viewChild.required<GanttDemoDisclosure>('interchange');
    readonly review = signal<Review | null>(null);
    readonly accepted = signal<readonly string[]>([]);
    readonly losses = computed<Losses>(() => {
        const review = this.review();

        return review?.kind === 'import' ? review.candidate.losses : review?.kind === 'export' ? review.losses : [];
    });
    readonly reviewed = computed(() => this.losses().every((loss) => loss.disposition === 'exact' || (loss.disposition !== 'blocked' && this.accepted().includes(loss.id))));
    readonly native = signal<string | null>(null);
    readonly dataArtifact = signal<GanttArtifact | null>(null);
    readonly busy = signal(false);
    readonly progress = signal('');
    readonly message = signal('Capture native JSON or create and preview a substantial data export. Choose a local font for visual output.');
    readonly dataFormatOptions: { label: string; value: 'mspdi' | 'xlsx' }[] = [
        { label: 'Project XML', value: 'mspdi' },
        { label: 'XLSX', value: 'xlsx' }
    ];
    readonly dataFormat = signal<'mspdi' | 'xlsx'>('mspdi');
    readonly visualFormatOptions = (['svg', 'pdf', 'png', 'jpeg'] as const).map((value) => ({ value, label: value.toUpperCase() }));
    readonly visualFormat = signal<GanttExportOptions['format']>('svg');
    readonly font = signal<Uint8Array | null>(null);
    readonly collapsed = computed(() => this.expanded().length === 0);
    readonly baselineIds = signal<readonly string[]>([]);
    readonly expanded = signal<readonly GanttTaskRef[]>(Array.from({ length: 5 }, (_, index) => ({ projectId: 'delivery', taskId: \`level-\${index}\` })));
    readonly options = computed<GanttExportOptions>(() => ({
        format: this.visualFormat(),
        zone: 'UTC',
        rowHeight: 32,
        baselines: this.baselineIds(),
        fonts: this.font() ? [{ id: 'report', family: 'Application report font', weight: 400, style: 'normal', embedding: 'permitted', bytes: this.font()! }] : [],
        representations: [{ id: 'report-name', render: ({ task, box }) => ({ ok: true, value: [{ kind: 'text', text: task.name, x: box.x + 4, y: box.y + 14, fontId: 'report', fontSize: 10, color: '#17303d' }], diagnostics: [] }) }]
    }));
    private readonly visualCapture = signal<{ artifact: GanttArtifact; options: GanttExportOptions } | null>(null);
    readonly visualArtifact = computed(() => {
        const capture = this.visualCapture();

        return capture?.options === this.options() ? capture.artifact : null;
    });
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
    private controller: AbortController | null = null;
    private request = 0;
    private fontRequest = 0;
    constructor() {
        let currentModel = this.store.getSnapshot().model;
        const unsubscribe = this.store.subscribe(() => {
            const snapshot = this.store.getSnapshot();

            if (snapshot.model !== currentModel) {
                currentModel = snapshot.model;
                this.dataArtifact.set(null);
                this.visualCapture.set(null);

                if (this.review()?.kind === 'export') {
                    this.review.set(null);
                    this.accepted.set([]);
                    this.message.set('The plan changed. Review the current plan before creating a data export.');
                }
            }

            const expanded = this.expanded().filter((ref) => snapshot.model.tasks.some((task) => task.projectId === ref.projectId && task.id === ref.taskId));

            if (expanded.length !== this.expanded().length) this.expanded.set(expanded);

            this.baselineIds.update((ids) => ids.filter((id) => snapshot.model.baselines.some((baseline) => baseline.id === id)));
        });

        inject(DestroyRef).onDestroy(() => {
            this.fontRequest++;
            unsubscribe();
            this.cancel();
        });
    }
    cancel(): void {
        this.request++;
        this.controller?.abort();
        this.controller = null;
        this.busy.set(false);
        this.progress.set('');
    }
    changeFormat(format: 'mspdi' | 'xlsx'): void {
        this.cancel();
        this.dataFormat.set(format);
        this.review.set(null);
        this.accepted.set([]);
        this.dataArtifact.set(null);
    }
    accept(id: string, selected: boolean): void {
        this.accepted.update((values) => (selected ? [...values.filter((entry) => entry !== id), id] : values.filter((entry) => entry !== id)));
    }
    saveNative(): void {
        const result = serializeGanttModel(this.store.getSnapshot().model);

        this.native.set(result.ok ? result.value : null);
        this.message.set(result.ok ? 'Captured native JSON, including preserved cost readiness. No cost calculation ran.' : result.diagnostics.map((issue) => issue.message).join(' '));
    }
    previewNative(): void {
        const source = this.native();

        if (!source) return;

        const result = deserializeGanttModel(source);

        this.review.set(result.ok ? { kind: 'native', model: result.value, base: this.store.getVersionContext() } : null);
        this.accepted.set([]);
        if (result.ok) this.interchange().open();

        this.message.set(result.ok ? 'Native candidate validated. Apply deliberately to keep one undoable replacement.' : result.diagnostics.map((issue) => issue.message).join(' '));
    }
    async captureBaselines(): Promise<void> {
        const existing = this.store.getSnapshot().model.baselines;
        const commands = ['approved', 'forecast'].filter((id) => !existing.some((entry) => entry.id === id)).map((id) => ({ kind: 'capture-baseline' as const, projectId: 'delivery', id, name: id, at: '2026-11-17T08:00:00Z' }));
        const result = await this.root().getActions().execute(commands);

        this.baselineIds.set(this.store.getSnapshot().model.baselines.map((entry) => entry.id));
        this.message.set(result.status);
    }
    async readFont(file: File): Promise<void> {
        const request = ++this.fontRequest;

        this.font.set(null);
        this.visualCapture.set(null);

        try {
            const bytes = new Uint8Array(await file.arrayBuffer());

            if (request !== this.fontRequest) return;

            this.font.set(bytes);
            this.message.set(\`Using \${file.name} with your embedding permission.\`);
        } catch {
            if (request === this.fontRequest) this.message.set('The report font could not be read.');
        }
    }
    receive(result: GanttResult<GanttArtifact>, options: GanttExportOptions): void {
        if (options !== this.options() || (result.ok && result.value.context.editRevision !== this.store.getVersionContext().editRevision)) return;

        this.visualCapture.set(result.ok ? { artifact: result.value, options } : null);
        this.message.set(result.ok ? \`\${result.value.filename}: \${result.value.bytes.length.toLocaleString()} bytes.\` : result.diagnostics.map((issue) => issue.message).join(' '));
    }
    async readFile(file: File): Promise<void> {
        if (!file) return;

        if (file.size > 64 * 1024 * 1024) {
            this.message.set('The file exceeds the 64 MiB source limit.');

            return;
        }

        await this.preview(new Uint8Array(await file.arrayBuffer()));
    }
    async roundTrip(): Promise<void> {
        const artifact = this.dataArtifact();

        if (artifact) await this.preview(artifact.bytes);
    }
    private async preview(bytes: Uint8Array): Promise<void> {
        this.cancel();
        const request = this.request;
        const controller = (this.controller = new AbortController());
        const base = this.store.getVersionContext();
        const common = {
            signal: controller.signal,
            onProgress: (event: { stage: string }) => {
                if (request === this.request) this.progress.set(event.stage);
            }
        };

        this.busy.set(true);
        this.review.set(null);
        this.accepted.set([]);
        let result =
            this.dataFormat() === 'mspdi'
                ? await importGanttMspdi(bytes, {
                      ...common,
                      profile: 'mspdi-project-2007-plus-1',
                      sourceZone: 'UTC',
                      datePolicy: 'project-local',
                      sourceId: 'private-report',
                      target: { documentId: base.documentId, externalIds: this.store.getSnapshot().model.externalIds }
                  })
                : await importGanttXlsx(bytes, { ...common, profile: 'primeui-gantt-data-1' });

        if (result.ok && this.dataFormat() === 'mspdi') {
            const project = result.value.idMap.find((entry) => entry.entity === 'project');
            const current = this.store.getSnapshot().model;
            const externalIds = project
                ? [...current.externalIds.filter((entry) => !(entry.system === project.system && entry.fileId === project.fileId && entry.entity === 'project')), { ...project, localId: current.projects[0].id }]
                : current.externalIds;

            result = await importGanttMspdi(bytes, { ...common, profile: 'mspdi-project-2007-plus-1', sourceZone: 'UTC', datePolicy: 'project-local', sourceId: 'private-report', target: { documentId: base.documentId, externalIds } });
        }

        if (request !== this.request) return;

        this.busy.set(false);
        this.progress.set('');
        if (result.ok) this.review.set({ kind: 'import', candidate: result.value, base });

        this.message.set(result.ok ? 'Review mappings and every nonexact loss before applying. The accepted plan is unchanged.' : result.diagnostics.map((issue) => issue.message).join(' '));
    }
    async apply(): Promise<void> {
        const review = this.review();

        if (!review || review.kind === 'export' || !this.reviewed()) return;

        const commands = review.kind === 'native' ? { ok: true as const, value: [{ kind: 'replace-document' as const, model: review.model }], diagnostics: [] } : review.candidate.toCommands({ acceptedLossIds: this.accepted() });

        if (!commands.ok) {
            this.message.set(commands.diagnostics.map((issue) => issue.message).join(' '));

            return;
        }

        const result = await this.store.transact({ id: createId(), base: review.base, origin: { kind: 'import' }, commands: commands.value, calculationPolicy: 'allow-conflicted' });

        this.message.set(result.status === 'committed' ? 'Reviewed replacement committed once. Undo restores the previous complete document.' : result.diagnostics.map((issue) => issue.message).join(' ') || result.status);
        if (result.status === 'committed') this.review.set(null);
    }
    async exportData(): Promise<void> {
        this.cancel();
        const request = this.request;
        const controller = (this.controller = new AbortController());
        const snapshot = this.store.getSnapshot();
        const format = this.dataFormat();
        const review = this.review();
        const reviewedSource = review?.kind === 'export' && review.model === snapshot.model && review.format === format;

        if (!reviewedSource) this.accepted.set([]);

        const common = {
            signal: controller.signal,
            acceptedLossIds: this.accepted(),
            onProgress: (event: { stage: string }) => {
                if (request === this.request) this.progress.set(event.stage);
            }
        };

        this.busy.set(true);
        const result =
            format === 'mspdi'
                ? await exportGanttMspdi(snapshot, { ...common, profile: 'mspdi-project-2007-plus-1', sourceZone: 'UTC', datePolicy: 'project-local', baselineSlots: snapshot.model.baselines.map((entry, slot) => ({ baselineId: entry.id, slot })) })
                : await exportGanttXlsx(snapshot, common);

        if (request !== this.request) return;

        this.busy.set(false);
        this.progress.set('');

        if (snapshot.model !== this.store.getSnapshot().model) {
            this.message.set('The plan changed. Review the current plan before creating a data export.');

            return;
        }

        if (!result.ok) {
            const losses: Losses = result.diagnostics
                .filter((issue) => issue.code === 'loss-review-required')
                .map((issue) => ({ id: issue.recoveries[0].id, path: issue.path, entities: issue.entities, disposition: issue.recoveries[0].id.split(':')[0] as Losses[number]['disposition'], message: issue.recoveries[0].label }));

            this.review.set(losses.length ? { kind: 'export', model: snapshot.model, format, losses } : null);
            this.message.set(losses.length ? 'Review export losses, then choose Review / create data export again.' : result.diagnostics.map((issue) => issue.message).join(' '));

            return;
        }

        this.dataArtifact.set(result.value);
        this.review.set(null);
        this.accepted.set([]);
        this.message.set(\`\${format.toUpperCase()} artifact ready. Download or preview it explicitly.\`);
    }
    download(artifact: GanttArtifact | null): void {
        downloadArtifact(artifact);
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'id.ts', code: { typescript: L_id_ed1189 } },
        { name: 'downloadArtifact.ts', code: { typescript: L_downloadArtifact_abef41 } },
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_f4e2e5 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoFile.ts', code: { typescript: L_GanttDemoFile_4fb7ea } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoIdentityMappings.ts', code: { typescript: L_GanttDemoIdentityMappings_efc4b7 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
