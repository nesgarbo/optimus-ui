import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { FixedDatePermitHandoverDemo } from '../../demos/examples-fixed-date-permit-handover-fixed-date-permit-handover-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttScenarioLayout_1e0d32, L_GanttWorkflowControls_3257ab, L_fixture_c85b56, L_id_ed1189, L_schedule_3a74c6 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-fixed-date-permit-handover-protect-the-handover-date-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, FixedDatePermitHandoverDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The permit must be handed over on 12 February at 16:00 UTC. The inspection office has two closures during the plan.</p>
        </app-docsectiontext>
        <div class="card">
            <fixed-date-permit-handover-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">FixedDatePermitHandoverDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                The plan opens in <strong>Backward</strong>. Compare free and total slack on <strong>Fire inspection</strong>. The schedule reports six working hours before that activity affects a successor and 24 working hours against the project
                bound. Switch to <strong>Forward</strong> to see the earlier placement with the same fixed handover.
            </p>
            <p>
                Return to <strong>Backward</strong> and select <strong>Try a late inspection</strong>. The edit moves the fire inspection to the handover day. The notice must wait 24 elapsed hours after the inspection and leave four working hours for
                processing after publication. The warning gives the earliest notice time under the late inspection.
            </p>
            <p>Use <strong>Find inspection</strong> to jump to the conflict. Select <strong>Restore inspection</strong> to recover the accepted backward plan.</p>
        </app-docsectiontext>
    `
})
export class GanttExamplesFixedDatePermitHandoverProtectTheHandoverDateDoc {
    readonly demoMain: Code = {
        typescript: `import { createId } from '@/doc/gantt/shared/id';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { GanttRoot, injectGanttStore, type GanttColumn, type GanttDuration } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttDemoAction, GanttDemoChoice } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { fireInspection, handover, noticeLink, permitLinks, permitProject, publicNotice } from '@/doc/gantt/shared/fixed-date-permit-handover/fixture';
import { delayFireInspection, permitModel, permitRef, planDirection } from '@/doc/gantt/shared/fixed-date-permit-handover/schedule';

const dateFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const signedNumber = new Intl.NumberFormat('en-GB', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });
const postingLag = permitLinks.find(({ from, to }) => from === fireInspection && to === publicNotice)!.lag!.hours;
const clerkLag = permitLinks.find(({ from, to }) => from === publicNotice && to === handover)!.lag!.hours;

@Component({
    selector: 'fixed-date-permit-handover-demo',
    imports: [GanttModule, GanttDemoAction, GanttDemoChoice, ScenarioLayout],
    template: \`
        <section class="permit-desk min-w-0 overflow-hidden rounded-lg border border-surface" aria-label="Occupancy permit desk">
            <header class="flex flex-wrap items-start justify-between gap-x-5 gap-y-3 bg-surface-50 p-3 sm:p-4 dark:bg-surface-900">
                <div class="min-w-0">
                    <h3 class="m-0 text-base font-semibold">Occupancy permit desk</h3>
                    <p class="m-0 mt-1 text-sm text-muted-color">Statutory handover {{ date(statutoryFinish) }} UTC</p>
                </div>
                <div class="flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label="Permit actions">
                    <gantt-demo-action appearance="primary" [disabled]="!ready() || direction() === 'forward'" [ariaDisabled]="busy()" (press)="tryLateInspection()">
                        <span class="grid place-items-center">
                            <span class="col-start-1 row-start-1" [class.invisible]="conflict()" [attr.aria-hidden]="conflict() ? 'true' : null">Try a late inspection</span>
                            <span class="col-start-1 row-start-1" [class.invisible]="!conflict()" [attr.aria-hidden]="!conflict() ? 'true' : null">Restore inspection</span>
                        </span>
                    </gantt-demo-action>
                    <gantt-demo-action appearance="text" [disabled]="!ready()" (press)="findInspection()">Find inspection</gantt-demo-action>
                    <gantt-demo-choice label="Planning direction" [options]="directions" [value]="direction()" (valueChange)="changeDirection($event)" [segmented]="true" [disabled]="!ready() || !!conflict()" />
                </div>
            </header>
            <div class="grid h-24 content-start gap-1 overflow-auto border-y border-surface px-3 py-2 text-sm sm:px-4" tabindex="0" role="status" aria-atomic="true">
                @if (issue(); as message) {
                    <span>{{ message }}</span>
                } @else if (conflict()) {
                    <span class="permit-warning"><strong>Constraint conflict</strong></span>
                    <span>The {{ postingHours }}-hour notice wait pushes publication to {{ date(earliestNotice()) }} UTC or later, past the statutory handover.</span>
                } @else if (inspection()?.finish; as end) {
                    <span
                        ><strong>{{ direction() === 'backward' ? 'Latest feasible' : 'Earliest feasible' }} inspection finish</strong> <time class="ms-2 tabular-nums" [attr.datetime]="end">{{ date(end) }} UTC</time></span
                    >
                    @if (direction() === 'forward') {
                        <span class="text-muted-color">Switch to Backward to try the late inspection.</span>
                    } @else {
                        <span class="text-muted-color">Allow {{ postingHours }} elapsed hours before publishing notice and {{ clerkHours }} working hours after publication.</span>
                    }
                } @else {
                    <span>Calculating permit dates…</span>
                }
            </div>

            <p-gantt-root
                scenarioLayout
                [store]="store"
                [projectId]="projectId"
                [columns]="columns()"
                [rowHeight]="compact() ? 66 : 54"
                [readOnly]="true"
                [showDefaultDiagnostics]="false"
                [class.permit-compact]="compact()"
                [class.permit-link-violated]="!!conflict()"
            >
                <span class="permit-activity" *pGanttCellDef="'activity'; let cell">
                    <strong>{{ cell.task.name }}</strong>
                    @if (cell.task.id === gate && cell.schedule?.finish; as finish) {
                        <small
                            >Fixed · <time [attr.datetime]="finish">{{ date(finish) }}</time></small
                        >
                    } @else if (cell.schedule?.status === 'conflicted') {
                        <small class="permit-warning">
                            Conflict
                            @if (cell.schedule.slack; as slack) {
                                · {{ hours(slack.total, slack.totalSign) }} total
                            }
                        </small>
                    } @else if (cell.schedule?.slack; as slack) {
                        <small>{{ hours(slack.free, slack.freeSign) }} free · {{ hours(slack.total, slack.totalSign) }} total</small>
                    }
                </span>
                <span class="permit-tip" *pGanttTooltipDef="let tooltip">
                    <strong>{{ tooltip.task.name }}</strong>
                    @if (tooltip.schedule?.finish; as finish) {
                        <span>Finish {{ date(finish) }} UTC</span>
                    }
                    @if (tooltip.schedule?.slack; as slack) {
                        <span>Free {{ hours(slack.free, slack.freeSign) }} · Total {{ hours(slack.total, slack.totalSign) }} working</span>
                    }
                </span>

                <p-gantt-workspace class="permit-workspace">
                    <p-gantt-grid label="Permit activities and working slack" />
                    <p-gantt-timeline label="Permit inspections and handover" [scale]="compact() ? 'week' : 'day'" [cellWidth]="compact() ? 84 : 76" />
                </p-gantt-workspace>
            </p-gantt-root>
            <div class="flex flex-wrap gap-x-4 gap-y-1 border-t border-surface px-3 py-2 text-xs text-muted-color sm:px-4" aria-label="Non-working exceptions">
                @for (closure of closures; track closure.id) {
                    <span
                        ><time class="font-medium text-color tabular-nums" [attr.datetime]="closure.date">{{ day(closure.date) }}</time> {{ closure.reason }}</span
                    >
                }
            </div>
        </section>
    \`,
    styles: \`
        fixed-date-permit-handover-demo {
            display: block;
            min-inline-size: 0;
        }
        .permit-desk p-gantt-root,
        .permit-desk .permit-workspace {
            border: 0;
            border-radius: 0;
        }
        .permit-desk .permit-workspace {
            block-size: 24rem;
            flex: none;
        }
        .permit-desk .permit-activity,
        .permit-desk .permit-tip {
            display: grid;
            gap: 0.125rem;
            min-inline-size: 0;
            line-height: 1.2;
            white-space: normal;
        }
        .permit-desk .permit-activity strong {
            font-size: 0.8125rem;
            font-weight: 550;
            overflow-wrap: anywhere;
        }
        .permit-desk .permit-activity small {
            color: var(--p-text-muted-color);
            font-size: 0.6875rem;
            font-variant-numeric: tabular-nums;
        }
        .permit-desk .permit-compact .permit-activity {
            text-wrap: balance;
        }
        .permit-desk .permit-warning,
        .permit-desk .permit-activity .permit-warning {
            color: light-dark(var(--p-red-700), var(--p-red-300));
        }
        .permit-desk .permit-link-violated [data-dependency-id='fire-inspection:public-notice'] {
            stroke: light-dark(var(--p-red-700), var(--p-red-300));
            stroke-dasharray: 4 2;
            stroke-width: 2;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class FixedDatePermitHandoverDemo {
    protected readonly projectId = permitProject.id;
    protected readonly store = injectGanttStore(permitModel, { calculation: { kind: 'project', projectId: this.projectId } });
    private readonly root = viewChild(GanttRoot);
    private readonly snapshot = signal(this.store.getSnapshot());
    protected readonly compact = signal(false);
    protected readonly busy = signal(false);
    protected readonly issue = signal('');
    protected readonly statutoryFinish = permitProject.statutoryFinish;
    protected readonly gate = handover;
    protected readonly postingHours = postingLag;
    protected readonly clerkHours = clerkLag;
    protected readonly closures = permitProject.closures;
    protected readonly columns = computed<readonly GanttColumn[]>(() => [{ id: 'activity', header: 'Activity / slack', width: this.compact() ? 148 : 216, value: { kind: 'builtin', field: 'name' } }]);
    protected readonly directions: { label: string; value: 'forward' | 'backward' }[] = [
        { label: 'Backward', value: 'backward' },
        { label: 'Forward', value: 'forward' }
    ];

    protected readonly direction = computed(() => this.snapshot().model.projects[0].direction);
    protected readonly ready = computed(() => !!this.snapshot().schedule && !!this.root());
    protected readonly inspection = computed(() => this.snapshot().schedule?.tasks.find(({ task }) => task.taskId === fireInspection));
    protected readonly conflict = computed(() => this.snapshot().diagnostics.find(({ code, entities }) => code === 'constraint-conflict' && entities.some(({ kind, id }) => kind === 'dependency' && id === noticeLink)));
    protected readonly earliestNotice = computed(() => Date.parse(this.inspection()?.finish ?? '') + postingLag * 3_600_000);

    constructor() {
        const destroy = inject(DestroyRef);
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        afterNextRender({
            read: () => {
                const update = (width: number) => this.compact.set(width < 520);
                const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));

                update(host.clientWidth);
                observer.observe(host);
                destroy.onDestroy(() => observer.disconnect());
            }
        });
        destroy.onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
        void this.store.calculate({}).then((result) => {
            if (!result.ok) this.issue.set(result.diagnostics[0]?.message ?? 'The permit plan could not be calculated.');
        });
    }

    protected async changeDirection(direction: 'forward' | 'backward'): Promise<void> {
        if (!this.ready() || this.busy() || this.conflict() || this.direction() === direction) return;

        await this.update(() =>
            this.store.transact({
                id: createId(),
                base: this.store.getVersionContext(),
                origin: { kind: 'api' },
                commands: planDirection(this.store, direction)
            })
        );
    }

    protected async tryLateInspection(): Promise<void> {
        if (!this.ready() || this.busy() || this.direction() === 'forward') return;

        await this.update(() =>
            this.conflict()
                ? this.store.undo({ id: createId() })
                : this.store.transact({
                      id: createId(),
                      base: this.store.getVersionContext(),
                      origin: { kind: 'api' },
                      calculationPolicy: 'allow-conflicted',
                      commands: [delayFireInspection(this.store)]
                  })
        );
    }

    private async update(execute: () => ReturnType<typeof this.store.transact>): Promise<void> {
        this.busy.set(true);
        this.issue.set('');

        try {
            const result = await execute();

            if (result.status !== 'committed') this.issue.set(result.diagnostics[0]?.message ?? 'The permit plan could not be updated.');
        } finally {
            this.busy.set(false);
        }
    }

    protected findInspection(): void {
        const actions = this.root()?.getActions();
        const ref = permitRef(fireInspection);

        actions?.select([ref]);
        actions?.reveal(ref);
    }

    protected date(instant: string | number): string {
        return dateFormat.format(typeof instant === 'number' ? instant : Date.parse(instant));
    }

    protected day(value: string): string {
        return dayFormat.format(Date.parse(value));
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
        { name: 'fixture.ts', code: { typescript: L_fixture_c85b56 } },
        { name: 'schedule.ts', code: { typescript: L_schedule_3a74c6 } }
    ];
}
