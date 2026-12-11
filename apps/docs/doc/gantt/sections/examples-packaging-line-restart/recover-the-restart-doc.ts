import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { PackagingLineRestartDemo } from '../../demos/examples-packaging-line-restart-packaging-line-restart-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttScenarioLayout_1e0d32, L_GanttWorkflowControls_3257ab, L_fixture_d3301a, L_id_ed1189, L_schedule_c02c60 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-packaging-line-restart-recover-the-restart-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PackagingLineRestartDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Line 4 is due back at noon on Friday. The acceptance test and quality release push the opening forecast two working hours past that deadline.</p>
        </app-docsectiontext>
        <div class="card">
            <packaging-line-restart-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">PackagingLineRestartDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                Select <strong>Shorten acceptance test</strong> to run the pre-approved eight-hour test. The forecast moves to Thursday at 14:00 UTC. The <strong>Restart line 4</strong> row shows the change from the opening forecast in elapsed hours.
                The readout shows the working time left before the deadline.
            </p>
            <p>
                Use <strong>Find test</strong> to inspect the test and its driving links. Washdown adds two working hours of drying time before the test can start. Change <strong>Signed baselines</strong> to compare the forecast with either capture.
                The variance above the chart is the live milestone finish minus the signed finish, in elapsed hours.
            </p>
            <p>Select <strong>Undo recovery</strong> to restore the 16-hour test and the Friday forecast.</p>
        </app-docsectiontext>
    `
})
export class GanttExamplesPackagingLineRestartRecoverTheRestartDoc {
    readonly demoMain: Code = {
        typescript: `import { createId } from '@/doc/gantt/shared/id';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { GanttRoot, queryGanttVariance, type GanttColumn, type GanttDuration, type GanttSnapshot, type GanttStore } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttDemoAction, GanttDemoChoice } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { acceptanceTest, recoveryHours, restartActivities, restartGate, restartLinks, restartProject, signedPlans } from '@/doc/gantt/shared/packaging-line-restart/fixture';
import { acceptanceDuration, openPackagingForecast, restartRef } from '@/doc/gantt/shared/packaging-line-restart/schedule';

const dateFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const signedNumber = new Intl.NumberFormat('en-GB', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });
const names = new Map(restartActivities.map(({ id, name }) => [id, name]));

@Component({
    selector: 'packaging-line-restart-demo',
    imports: [GanttModule, GanttDemoAction, GanttDemoChoice, ScenarioLayout],
    template: \`
        <section class="restart-board min-w-0 overflow-hidden rounded-lg border border-surface" aria-label="Line 4 release board">
            <header class="flex flex-col gap-3 bg-surface-50 p-3 sm:p-4 dark:bg-surface-900">
                <div class="min-w-0">
                    <h3 class="m-0 text-base font-semibold">Line 4 release board</h3>
                    <p class="m-0 mt-1 text-sm text-muted-color">Restart deadline {{ date(deadline) }} UTC</p>
                </div>
                <div class="flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label="Restart actions">
                    <gantt-demo-action appearance="primary" [disabled]="!ready()" [ariaDisabled]="busy()" (press)="changeForecast()">
                        <span class="grid place-items-center">
                            <span class="col-start-1 row-start-1" [class.invisible]="recovered()">Shorten acceptance test</span>
                            <span class="col-start-1 row-start-1" [class.invisible]="!recovered()">Undo recovery</span>
                        </span>
                    </gantt-demo-action>
                    <gantt-demo-action appearance="text" [disabled]="!ready()" (press)="findTest()">Find test</gantt-demo-action>
                    <gantt-demo-choice label="Signed baselines" [options]="baselineOptions" [(value)]="shownBaseline" />
                </div>
            </header>
            <div class="grid h-24 content-start gap-1 overflow-auto border-y border-surface px-3 py-2 text-sm sm:px-4" tabindex="0" role="status" aria-atomic="true">
                @if (issue(); as message) {
                    <span>{{ message }}</span>
                } @else if (restart()?.targetSlack; as target) {
                    <span>
                        <strong [class.restart-late]="target.duration.sign < 0">{{ target.duration.sign < 0 ? 'Deadline missed' : 'Within deadline' }}</strong>
                        <span class="ms-2 tabular-nums">{{ hours(target.duration.value, target.duration.sign) }} working slack</span>
                    </span>
                    <span class="text-muted-color">Acceptance test {{ testDuration() }} h · Driving links · {{ drivingNames() }}</span>
                    @if (variance().length) {
                        <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-color tabular-nums">
                            <strong class="font-medium text-color">Finish variance</strong>
                            @for (item of variance(); track item.id) {
                                <span>{{ item.label }} {{ item.finish ?? 'Unavailable' }}</span>
                            }
                        </div>
                    }
                } @else {
                    <span>Calculating forecast and signed plans…</span>
                }
            </div>

            @if (store(); as owner) {
                <p-gantt-root
                    scenarioLayout
                    [store]="owner"
                    [projectId]="projectId"
                    [columns]="columns()"
                    [baselineIds]="visibleBaselines()"
                    [rowHeight]="54"
                    [readOnly]="true"
                    [showDefaultDiagnostics]="false"
                    [class.drives-dry]="drivingIds().has('washdown:acceptance-test')"
                    [class.drives-weigh]="drivingIds().has('checkweigher:acceptance-test')"
                    [class.drives-release]="drivingIds().has('acceptance-test:quality-release')"
                    [class.drives-restart]="drivingIds().has('quality-release:line-restart')"
                >
                    <span class="restart-cell" *pGanttCellDef="'activity'; let cell">
                        <strong>{{ cell.task.name }}</strong>
                        @if (cell.task.id === milestone && cell.schedule?.finish; as finish) {
                            <small
                                ><time [attr.datetime]="finish">{{ date(finish) }}</time> · {{ finishDelta() }} vs opening</small
                            >
                        } @else if (cell.task.id === test) {
                            <small>{{ testDuration() }} h · {{ cell.schedule?.critical === 'driving' ? 'Driving' : 'Scheduled' }}</small>
                        } @else if (cell.schedule?.finish; as finish) {
                            <small
                                ><time [attr.datetime]="finish">{{ date(finish) }}</time></small
                            >
                        }
                    </span>
                    <span class="restart-tip" *pGanttTooltipDef="let tooltip">
                        <strong>{{ tooltip.task.name }}</strong>
                        @if (tooltip.schedule?.finish; as finish) {
                            <span>Finish {{ date(finish) }} UTC</span>
                        }
                        @if (tooltip.schedule?.slack; as slack) {
                            <span>Free {{ hours(slack.free, slack.freeSign) }} · Total {{ hours(slack.total, slack.totalSign) }} working</span>
                        }
                    </span>

                    <p-gantt-workspace class="restart-workspace">
                        <p-gantt-grid label="Line 4 activities" />
                        <p-gantt-timeline label="Line 4 restart forecast" [scale]="compact() ? 'week' : 'day'" [cellWidth]="compact() ? 184 : 96" />
                    </p-gantt-workspace>
                </p-gantt-root>
            }
        </section>
    \`,
    styles: \`
        packaging-line-restart-demo {
            display: block;
            min-inline-size: 0;
        }
        .restart-board p-gantt-root,
        .restart-board .restart-workspace {
            border: 0;
            border-radius: 0;
        }
        .restart-board .restart-workspace {
            block-size: 24rem;
            flex: none;
        }
        .restart-board .restart-cell,
        .restart-board .restart-tip {
            display: grid;
            gap: 0.125rem;
            min-inline-size: 0;
            line-height: 1.2;
            white-space: normal;
        }
        .restart-board .restart-cell strong {
            font-size: 0.8125rem;
            font-weight: 550;
            overflow-wrap: anywhere;
        }
        .restart-board .restart-cell small {
            color: var(--p-text-muted-color);
            font-size: 0.6875rem;
            font-variant-numeric: tabular-nums;
        }
        .restart-board .restart-late {
            color: light-dark(var(--p-amber-800), var(--p-amber-300));
        }
        .restart-board
            :is(
                .drives-dry [data-dependency-id='washdown:acceptance-test'],
                .drives-weigh [data-dependency-id='checkweigher:acceptance-test'],
                .drives-release [data-dependency-id='acceptance-test:quality-release'],
                .drives-restart [data-dependency-id='quality-release:line-restart']
            ) {
            stroke: light-dark(var(--p-primary-700), var(--p-primary-300));
            stroke-width: 2;
        }
        .restart-board [data-baseline-id='commissioning-signoff'] {
            --p-gantt-baseline-color: light-dark(var(--p-surface-500), var(--p-surface-400));
        }
        .restart-board [data-baseline-id='quality-signoff'] {
            --p-gantt-baseline-color: light-dark(var(--p-primary-700), var(--p-primary-300));
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class PackagingLineRestartDemo {
    private readonly destroy = inject(DestroyRef);
    private readonly root = viewChild(GanttRoot);
    private readonly snapshot = signal<GanttSnapshot | null>(null);
    private readonly openingFinish = signal<string | undefined>(undefined);
    protected readonly store = signal<GanttStore | null>(null);
    protected readonly compact = signal(false);
    protected readonly busy = signal(false);
    protected readonly issue = signal('');
    protected readonly projectId = restartProject.id;
    protected readonly deadline = restartProject.deadline;
    protected readonly milestone = restartGate;
    protected readonly test = acceptanceTest;
    protected readonly shownBaseline = signal('both');
    protected readonly baselineOptions = [{ label: 'Both signed plans', value: 'both' }, ...signedPlans.map(({ name, id }) => ({ label: name, value: id })), { label: 'Forecast only', value: 'none' }];
    protected readonly visibleBaselines = computed(() => signedPlans.filter(({ id }) => this.shownBaseline() === 'both' || this.shownBaseline() === id).map(({ id }) => id));
    protected readonly columns = computed<readonly GanttColumn[]>(() => [{ id: 'activity', header: 'Activity', width: this.compact() ? 148 : 216, value: { kind: 'builtin', field: 'name' } }]);

    protected readonly restart = computed(() => this.snapshot()?.schedule?.tasks.find(({ task }) => task.taskId === restartGate));
    private readonly acceptance = computed(() => this.snapshot()?.schedule?.tasks.find(({ task }) => task.taskId === acceptanceTest));
    protected readonly testDuration = computed(() => Number(this.acceptance()?.duration?.value ?? 0) / 3600);
    protected readonly recovered = computed(() => this.testDuration() === recoveryHours);
    protected readonly ready = computed(() => !!this.openingFinish() && !!this.root());
    protected readonly drivingIds = computed(() => new Set([...(this.acceptance()?.drivingDependencyIds ?? []), ...(this.restart()?.drivingDependencyIds ?? [])]));
    protected readonly drivingNames = computed(() =>
        restartLinks
            .filter(({ from, to }) => this.drivingIds().has(from + ':' + to) && (to === acceptanceTest || from === acceptanceTest))
            .map(({ from, to }) => (to === acceptanceTest ? names.get(from) : names.get(to)))
            .join(', ')
    );
    protected readonly finishDelta = computed(() => {
        const before = this.openingFinish();
        const after = this.restart()?.finish;

        return before && after ? signedNumber.format((Date.parse(after) - Date.parse(before)) / 3_600_000) + ' h' : 'Unavailable';
    });
    protected readonly variance = computed(() => {
        const snapshot = this.snapshot();

        if (!snapshot?.schedule) return [];

        return this.visibleBaselines().map((id) => {
            const result = queryGanttVariance(snapshot, id);
            const row = result.ok ? result.value.tasks.find(({ task, status }) => task.taskId === restartGate && status === 'comparable') : undefined;
            const baseline = signedPlans.find((plan) => plan.id === id)!;

            return { id, label: baseline.name, finish: row?.finish ? this.hours(row.finish.value, row.finish.sign) : undefined };
        });
    });

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        afterNextRender({
            read: () => {
                const update = (width: number) => this.compact.set(width < 520);
                const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));

                update(host.clientWidth);
                observer.observe(host);
                this.destroy.onDestroy(() => observer.disconnect());
            }
        });
        void this.open();
    }

    private async open(): Promise<void> {
        try {
            const owner = await openPackagingForecast();

            if (this.destroy.destroyed) {
                owner.dispose();

                return;
            }

            const update = () => this.snapshot.set(owner.getSnapshot());
            const unsubscribe = owner.subscribe(update);

            this.destroy.onDestroy(() => {
                unsubscribe();
                queueMicrotask(() => owner.dispose());
            });
            const result = await owner.calculate({});

            if (this.destroy.destroyed) return;

            if (!result.ok) throw new Error(result.diagnostics.map(({ message }) => message).join(' '));

            update();
            this.openingFinish.set(this.restart()?.finish);
            this.store.set(owner);
        } catch (error) {
            if (!this.destroy.destroyed) this.issue.set(error instanceof Error ? error.message : 'The forecast could not be opened.');
        }
    }

    protected async changeForecast(): Promise<void> {
        const owner = this.store();

        if (!owner || !this.ready() || this.busy()) return;

        this.busy.set(true);
        this.issue.set('');

        try {
            const result = this.recovered()
                ? await owner.undo({ id: createId() })
                : await owner.transact({
                      id: createId(),
                      base: owner.getVersionContext(),
                      origin: { kind: 'api' },
                      commands: [acceptanceDuration(owner, recoveryHours)]
                  });

            if (result.status !== 'committed') this.issue.set(result.diagnostics[0]?.message ?? 'The forecast could not be updated.');
        } finally {
            this.busy.set(false);
        }
    }

    protected findTest(): void {
        const actions = this.root()?.getActions();
        const ref = restartRef(acceptanceTest);

        actions?.select([ref]);
        actions?.reveal(ref);
    }

    protected date(instant: string): string {
        return dateFormat.format(Date.parse(instant));
    }

    protected hours(duration: GanttDuration, sign: 1 | -1): string {
        return signedNumber.format((Number(duration.value) * sign) / 3600) + ' h';
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'id.ts', code: { typescript: L_id_ed1189 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'fixture.ts', code: { typescript: L_fixture_d3301a } },
        { name: 'schedule.ts', code: { typescript: L_schedule_c02c60 } }
    ];
}
