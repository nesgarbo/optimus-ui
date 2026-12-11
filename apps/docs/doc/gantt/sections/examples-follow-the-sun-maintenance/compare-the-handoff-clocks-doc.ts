import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { FollowTheSunMaintenanceDemo } from '../../demos/examples-follow-the-sun-maintenance-follow-the-sun-maintenance-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttWorkflowControls_3257ab, L_MaintenancePlan_bc5ca6 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-follow-the-sun-maintenance-compare-the-handoff-clocks-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, FollowTheSunMaintenanceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The Berlin handoff opens selected. Choose <strong>New York</strong> in <strong>Display zone</strong> to see it move from Sunday morning to Saturday evening in the readout. In Berlin, both ends read 02:30. The offset drops from GMT+2
                to GMT+1, so the handoff spans 60 minutes.
            </p>
        </app-docsectiontext>
        <div class="card">
            <follow-the-sun-maintenance-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">FollowTheSunMaintenanceDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesFollowTheSunMaintenanceCompareTheHandoffClocksDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { createGanttModel, type GanttColumn, type GanttTaskRef, type GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttDemoAction, GanttDemoCheck, GanttDemoChoice } from '@/doc/gantt/shared/GanttWorkflowControls';
import {
    maintenanceAnchor,
    maintenanceCalendar,
    maintenanceCities,
    maintenanceHandoffId,
    maintenanceLinks,
    maintenanceLocales,
    maintenanceProjectId,
    maintenanceTasks,
    type MaintenanceLanguage,
    type MaintenanceZone
} from '@/doc/gantt/shared/follow-the-sun/MaintenancePlan';

const defaultLanguage = 'en-US';
const defaultZone = maintenanceCities.berlin.zone;
const tasksById = new Map(maintenanceTasks.map((task) => [task.id, task]));
const plan = createGanttModel({
    id: 'follow-the-sun-maintenance',
    projects: [{ id: maintenanceProjectId, name: 'Follow-the-sun maintenance', zone: defaultZone, anchor: maintenanceAnchor, calendarId: maintenanceCalendar.id }],
    calendars: [maintenanceCalendar],
    tasks: maintenanceTasks.map(({ id, name, start, finish }) => ({ id, name: name[defaultLanguage], mode: 'manual', start, finish })),
    dependencies: maintenanceLinks.map(([from, to]) => ({
        id: from + '-' + to,
        projectId: maintenanceProjectId,
        from: { projectId: maintenanceProjectId, taskId: from },
        to: { projectId: maintenanceProjectId, taskId: to },
        type: 'FS',
        lag: { kind: 'duration', value: { value: 0, unit: 'hour', basis: 'elapsed' }, sign: 1, calendar: { kind: 'successor' } }
    }))
});

if (!plan.ok) throw new Error(plan.diagnostics.map(({ message }) => message).join('\\n'));

const model = plan.value;

@Component({
    selector: 'follow-the-sun-maintenance-demo',
    imports: [GanttModule, GanttDemoAction, GanttDemoCheck, GanttDemoChoice],
    template: \`
        <section class="maintenance" [attr.lang]="language()" [attr.dir]="direction()">
            <div class="maintenance-toolbar">
                <div class="maintenance-choices">
                    <div class="maintenance-field">
                        <span aria-hidden="true">{{ copy().zone }}</span>
                        <gantt-demo-choice [label]="copy().zone" [options]="zones()" [(value)]="zone" />
                    </div>
                    <div class="maintenance-field">
                        <span aria-hidden="true">{{ copy().language }}</span>
                        <gantt-demo-choice [label]="copy().language" [options]="languages" [(value)]="language" />
                    </div>
                </div>
                <div class="maintenance-view">
                    <gantt-demo-check [label]="copy().rtl" [(checked)]="rtl" />
                    <gantt-demo-check [label]="copy().reverse" [(checked)]="reverse" />
                    <gantt-demo-action appearance="text" [class.maintenance-reset-muted]="!displayChanged()" [ariaDisabled]="!displayChanged()" (press)="resetDisplay()">{{ copy().reset }}</gantt-demo-action>
                </div>
            </div>

            <div class="maintenance-readout" role="status" tabindex="0">
                @if (readout(); as handoff) {
                    <div class="maintenance-identity">
                        <strong>{{ handoff.name }}</strong>
                        <span class="maintenance-meta">
                            <bdi dir="ltr">{{ handoff.id }}</bdi>
                            @if (handoff.id === handoffId) {
                                <span>{{ copy().clockChange }}</span>
                            }
                        </span>
                        <span>{{ handoff.elapsed }}</span>
                    </div>
                    <dl class="maintenance-times">
                        @for (edge of handoff.edges; track edge.instant) {
                            <div>
                                <dt>{{ edge.label }}</dt>
                                <dd>
                                    <time [attr.datetime]="edge.instant">
                                        <span class="maintenance-clock"
                                            ><bdi>{{ edge.clock }}</bdi
                                            ><bdi class="maintenance-offset">{{ edge.offset }}</bdi></span
                                        >
                                        <bdi>{{ edge.date }}</bdi>
                                    </time>
                                </dd>
                            </div>
                        }
                    </dl>
                } @else {
                    <span>{{ copy().empty }}</span>
                }
            </div>

            <div class="maintenance-axis">{{ earlierAtLeft() ? copy().earlierLeft : copy().earlierRight }}</div>
            <p-gantt-root
                [value]="model"
                [projectId]="projectId"
                [columns]="columns()"
                [readOnly]="true"
                [useWorker]="false"
                [rowHeight]="48"
                [(selection)]="selection"
                [displayZone]="zone()"
                [locale]="copy().intl"
                [text]="text()"
                [direction]="direction()"
                [timeDirection]="timeDirection()"
                [showDefaultDiagnostics]="false"
            >
                <p-gantt-workspace [gridWidth]="156">
                    <p-gantt-grid />
                    <p-gantt-timeline [cellWidth]="256" />
                </p-gantt-workspace>
                <ng-container *pGanttCellDef="'name'; let cell">
                    @if (taskFor(cell.task.id); as task) {
                        <span class="maintenance-task">
                            <bdi>{{ task.name[language()] }}</bdi>
                            <small>{{ cityName(task.city) }}</small>
                        </span>
                    }
                </ng-container>
                <ng-container *pGanttTaskbarDef="let bar">{{ taskFor(bar.task.id)?.name?.[language()] }}</ng-container>
            </p-gantt-root>
        </section>
    \`,
    styles: \`
        :host {
            display: block;
            min-inline-size: 0;
        }

        .maintenance {
            container-type: inline-size;
            border: 1px solid var(--p-content-border-color);
            border-radius: var(--p-content-border-radius);
            color: var(--p-text-color);
            background: var(--p-content-background);
            text-align: start;
        }

        .maintenance[lang='ar-AE'] {
            letter-spacing: normal;
        }

        .maintenance-toolbar,
        .maintenance-readout {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem 1rem;
            padding: 0.75rem 1rem;
        }

        .maintenance-toolbar {
            align-items: flex-end;
        }

        .maintenance-choices,
        .maintenance-view,
        .maintenance-clock,
        .maintenance-meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.25rem 0.75rem;
        }

        .maintenance-view {
            min-block-size: 2.25rem;
        }

        .maintenance-field {
            display: grid;
            gap: 0.25rem;
            min-inline-size: 0;
        }

        .maintenance-field > span,
        .maintenance-view,
        .maintenance-axis,
        .maintenance-readout {
            font-size: 0.875rem;
        }

        .maintenance-field > span {
            color: var(--p-text-muted-color);
        }

        .maintenance-reset-muted {
            opacity: var(--p-disabled-opacity);
        }

        .maintenance-readout {
            justify-content: flex-start;
            gap: 0.75rem 2rem;
            border-block: 1px solid var(--p-content-border-color);
            background: light-dark(var(--p-surface-50), var(--p-surface-900));
            box-sizing: border-box;
            block-size: 7.5rem;
            align-content: flex-start;
            overflow: auto;
        }

        .maintenance-identity,
        .maintenance-times time,
        .maintenance-task {
            display: grid;
        }

        .maintenance-identity {
            flex: 0 1 auto;
            gap: 0.25rem;
        }

        .maintenance-identity strong {
            font-size: 1.125rem;
            font-weight: 600;
            line-height: 1.35;
        }

        .maintenance-times {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.5rem 1.5rem;
            margin: 0;
        }

        .maintenance-times dd {
            margin: 0;
        }

        .maintenance-times dt,
        .maintenance-times time > bdi,
        .maintenance-meta,
        .maintenance-identity > span:last-child,
        .maintenance-offset,
        .maintenance-task small,
        .maintenance-axis {
            color: var(--p-text-muted-color);
        }

        .maintenance-times time,
        .maintenance-meta {
            font-variant-numeric: tabular-nums;
        }

        .maintenance-clock {
            gap: 0.125rem 0.375rem;
            align-items: baseline;
        }

        .maintenance-clock > bdi:first-child {
            color: var(--p-text-color);
            font-size: 1.375rem;
            font-weight: 600;
            line-height: 1.3;
        }

        .maintenance-offset,
        .maintenance-meta {
            font-size: 0.8125rem;
        }

        .maintenance-axis {
            padding: 0.5rem 1rem;
        }

        p-gantt-root {
            inline-size: 100%;
            min-inline-size: 0;
            border-width: 1px 0 0;
            border-radius: 0 0 var(--p-content-border-radius) var(--p-content-border-radius);
        }

        p-gantt-workspace {
            flex: none;
            block-size: 24rem;
        }

        .maintenance-task {
            min-inline-size: 0;
            white-space: normal;
            line-height: 1rem;
            overflow-wrap: anywhere;
        }

        .maintenance-task small {
            font-size: 0.8125rem;
        }

        @container (max-width: 35rem) {
            .maintenance-toolbar,
            .maintenance-readout {
                padding-inline: 0.75rem;
            }

            .maintenance-view {
                inline-size: 100%;
            }

            .maintenance-readout {
                block-size: 11rem;
            }

            .maintenance-times {
                inline-size: 100%;
            }

            .maintenance-axis {
                padding-inline: 0.75rem;
            }

            p-gantt-workspace {
                block-size: 21rem;
            }
        }

        @container (max-width: 23rem) {
            .maintenance-task {
                font-size: 0.8125rem;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FollowTheSunMaintenanceDemo {
    protected readonly model = model;
    protected readonly projectId = maintenanceProjectId;
    protected readonly handoffId = maintenanceHandoffId;
    protected readonly taskFor = (id: string) => tasksById.get(id);
    protected readonly zone = signal<MaintenanceZone>(defaultZone);
    protected readonly language = signal<MaintenanceLanguage>(defaultLanguage);
    protected readonly selection = signal<readonly GanttTaskRef[]>([{ projectId: maintenanceProjectId, taskId: maintenanceHandoffId }]);
    protected readonly rtl = signal(false);
    protected readonly reverse = signal(false);
    protected readonly direction = computed(() => (this.rtl() ? 'rtl' : 'ltr'));
    protected readonly timeDirection = computed(() => (this.reverse() ? 'reverse' : 'forward'));
    protected readonly earlierAtLeft = computed(() => this.rtl() === this.reverse());
    protected readonly displayChanged = computed(() => this.zone() !== defaultZone || this.language() !== defaultLanguage || this.rtl() || this.reverse());
    protected readonly copy = computed(() => maintenanceLocales[this.language()]);
    protected readonly languages = (Object.keys(maintenanceLocales) as MaintenanceLanguage[]).map((value) => ({ value, label: maintenanceLocales[value].label }));
    protected readonly zones = computed(() => Object.values(maintenanceCities).map(({ zone: value, name }) => ({ value, label: name[this.language()] })));
    protected readonly columns = computed<readonly GanttColumn[]>(() => [{ id: 'name', header: this.copy().tasks, width: 156, value: { kind: 'builtin', field: 'name' } }]);
    private readonly formats = computed(() => {
        const locale = this.copy().intl;
        const timeZone = this.zone();

        return {
            date: new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'medium' }),
            clock: new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
            offset: new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'shortOffset' }),
            minutes: new Intl.NumberFormat(locale, { style: 'unit', unit: 'minute', unitDisplay: 'long' })
        };
    });

    protected readonly text = computed<GanttTextOverrides>(() => {
        const language = this.language();
        const copy = this.copy();
        const formats = this.formats();

        return {
            tasks: copy.tasks,
            timeline: copy.timeline,
            formatTaskLabel: (task) => {
                const record = this.taskFor(task.id);

                if (!record) return task.name;

                const times = [record.start, record.finish].map((instant) => {
                    const { date, clock, offset } = this.displayTime(instant, formats);

                    return \`\${date} \${clock} \${offset}\`;
                });

                return [record.name[language], record.id, ...times].join(' · ');
            }
        };
    });

    protected readonly readout = computed(() => {
        const ref = this.selection().at(-1);
        const task = ref && this.taskFor(ref.taskId);

        if (!task) return null;

        const formats = this.formats();
        const copy = this.copy();

        return {
            id: task.id,
            name: task.name[this.language()],
            elapsed: formats.minutes.format((Date.parse(task.finish) - Date.parse(task.start)) / 60_000),
            edges: [
                { label: copy.start, ...this.displayTime(task.start, formats) },
                { label: copy.finish, ...this.displayTime(task.finish, formats) }
            ]
        };
    });

    protected cityName(city: keyof typeof maintenanceCities): string {
        return maintenanceCities[city].name[this.language()];
    }

    protected resetDisplay(): void {
        this.zone.set(defaultZone);
        this.language.set(defaultLanguage);
        this.rtl.set(false);
        this.reverse.set(false);
    }

    private displayTime(instant: string, formats: { date: Intl.DateTimeFormat; clock: Intl.DateTimeFormat; offset: Intl.DateTimeFormat }) {
        const date = new Date(instant);

        return {
            instant,
            date: formats.date.format(date),
            clock: formats.clock.format(date),
            offset: formats.offset.formatToParts(date).find(({ type }) => type === 'timeZoneName')?.value ?? ''
        };
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'MaintenancePlan.ts', code: { typescript: L_MaintenancePlan_bc5ca6 } }
    ];
}
