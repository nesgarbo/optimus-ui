import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { LocalizationDemo } from '../../demos/features-internationalization-time-labels-localization-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoDisclosure_a7b94a, L_GanttDemoPopover_e7cdcf, L_GanttScenarioLayout_1e0d32, L_GanttWorkflowControls_3257ab } from '../features-d2-listings';

@Component({
    selector: 'gantt-features-internationalization-time-labels-use-the-header-range-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, LocalizationDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The default header and dates use the root locale and display zone. For a custom caption, use <i>pGanttHeaderDef</i> with <i>'timeline'</i> and read the typed header <i>range</i>. The runtime continues to own the interval geometry and
                scrolling.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Implement <i>formatStart</i> in your component with an <i>Intl.DateTimeFormat</i> configured for the same display zone as the root. A formatter with <i>hour: 'numeric'</i> and <i>hour12: true</i> gives a 12-hour caption. Formatting a
                label leaves the accepted instant intact.
            </p>
            <p>Try <strong>UTC</strong> and <strong>New York</strong> to see the default Timeline boundaries, start column, and localized start readout change together. The authored UTC instant stays fixed.</p>
        </app-docsectiontext>
        <div class="card">
            <localization-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">LocalizationDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>See <a [routerLink]="'/gantt/features/customization/cells-headers'" class="doc-link">Cells and Headers</a> for header definitions.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationTimeLabelsUseTheHeaderRangeDoc {
    readonly code1: Code = { html: `<span *pGanttHeaderDef="'timeline'; let header"> {{ header.range ? formatStart(header.range.start) : header.label }} </span>` };
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createGanttModel, type GanttColumn, type GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';

interface LocaleExample {
    label: string;
    value: string;
    firstDay: 1 | 6 | 7;
    direction?: 'rtl';
    text: Pick<Required<GanttTextOverrides>, 'tasks' | 'timeline' | 'editTask'>;
    labels: { task: string; start: string; survey: string; report: string; firstWeekday: string; authoredStart: string; details: string; close: string };
}

const locales: LocaleExample[] = [
    {
        label: 'English',
        value: 'en-US',
        firstDay: 7,
        text: { tasks: 'Tasks', timeline: 'Timeline', editTask: 'Edit task' },
        labels: { task: 'Task', start: 'Start', survey: 'Field survey', report: 'Survey report', firstWeekday: 'First weekday', authoredStart: 'Authored start', details: 'Survey details', close: 'Close' }
    },
    {
        label: 'Türkçe',
        value: 'tr-TR',
        firstDay: 1,
        text: { tasks: 'Görevler', timeline: 'Zaman çizelgesi', editTask: 'Görevi düzenle' },
        labels: { task: 'Görev', start: 'Başlangıç', survey: 'Saha incelemesi', report: 'İnceleme raporu', firstWeekday: 'Haftanın ilk günü', authoredStart: 'Kayıtlı başlangıç', details: 'İnceleme ayrıntıları', close: 'Kapat' }
    },
    {
        label: 'Deutsch',
        value: 'de-DE',
        firstDay: 1,
        text: { tasks: 'Aufgaben', timeline: 'Zeitachse', editTask: 'Aufgabe bearbeiten' },
        labels: { task: 'Aufgabe', start: 'Beginn', survey: 'Vor-Ort-Erhebung', report: 'Erhebungsbericht', firstWeekday: 'Erster Wochentag', authoredStart: 'Gespeicherter Beginn', details: 'Details zur Erhebung', close: 'Schließen' }
    },
    {
        label: 'Français',
        value: 'fr-FR',
        firstDay: 1,
        text: { tasks: 'Tâches', timeline: 'Chronologie', editTask: 'Modifier la tâche' },
        labels: { task: 'Tâche', start: 'Début', survey: 'Relevé de terrain', report: 'Rapport de relevé', firstWeekday: 'Premier jour de la semaine', authoredStart: 'Début enregistré', details: 'Détails du relevé', close: 'Fermer' }
    },
    {
        label: '日本語',
        value: 'ja-JP',
        firstDay: 7,
        text: { tasks: 'タスク', timeline: 'タイムライン', editTask: 'タスクを編集' },
        labels: { task: 'タスク', start: '開始', survey: '現地調査', report: '調査報告書', firstWeekday: '週の最初の曜日', authoredStart: '記録された開始日時', details: '調査の詳細', close: '閉じる' }
    },
    {
        label: 'العربية',
        value: 'ar-EG',
        firstDay: 6,
        direction: 'rtl',
        text: { tasks: 'المهام', timeline: 'المخطط الزمني', editTask: 'تحرير المهمة' },
        labels: { task: 'المهمة', start: 'البدء', survey: 'المسح الميداني', report: 'تقرير المسح', firstWeekday: 'أول أيام الأسبوع', authoredStart: 'البدء المسجّل', details: 'تفاصيل المسح', close: 'إغلاق' }
    }
];

const surveyStart = '2026-11-17T02:00:00Z';
const monday = Date.UTC(2026, 10, 16);
const day = 86_400_000;

@Component({
    selector: 'localization-demo',
    imports: [FormsModule, SelectButton, GanttModule, ScenarioLayout, GanttDemoControls, GanttDemoDisclosure],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Display settings">
            <div class="grid min-w-0 gap-1">
                <span id="gantt-localization-locale" class="text-xs font-medium text-muted-color">Locale</span>
                <p-selectbutton class="max-w-full flex-wrap" ariaLabelledBy="gantt-localization-locale" [options]="locales" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="locale()" (ngModelChange)="locale.set($event)" />
            </div>
            <div class="grid min-w-0 gap-1">
                <span id="gantt-localization-zone" class="text-xs font-medium text-muted-color">Display zone</span>
                <p-selectbutton class="max-w-full flex-wrap" ariaLabelledBy="gantt-localization-zone" [options]="zones" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="zone()" (ngModelChange)="zone.set($event)" />
            </div>
        </gantt-demo-controls>
        <div [attr.lang]="locale()" [attr.dir]="direction()">
            <p-gantt-root
                scenarioLayout
                [value]="model()"
                [useWorker]="false"
                projectId="field"
                [readOnly]="true"
                [columns]="columns()"
                [locale]="locale()"
                [displayZone]="zone()"
                [direction]="direction()"
                [text]="profile().text"
                [showDefaultDiagnostics]="false"
            >
                <p-gantt-workspace style="max-height: 16rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="100" /></p-gantt-workspace>
            </p-gantt-root>
            <div class="mt-3 flex flex-wrap items-center gap-3">
                <dl class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    <div>
                        <dt class="text-muted-color">{{ profile().labels.firstWeekday }}</dt>
                        <dd>{{ firstWeekday() }}</dd>
                    </div>
                    <div>
                        <dt class="text-muted-color">{{ profile().labels.start }}</dt>
                        <dd>
                            <time [attr.datetime]="surveyStart">{{ displayStart() }}</time> <bdi>({{ zone() }})</bdi>
                        </dd>
                    </div>
                </dl>
                <gantt-demo-disclosure [label]="profile().labels.details" [direction]="direction()" [language]="locale()" [closeLabel]="profile().labels.close">
                    <dl class="grid gap-3 text-sm">
                        <div>
                            <dt class="text-muted-color">{{ profile().labels.task }}</dt>
                            <dd>{{ profile().labels.survey }}</dd>
                        </div>
                        <div>
                            <dt class="text-muted-color">{{ profile().labels.start }}</dt>
                            <dd>
                                <time [attr.datetime]="surveyStart">{{ displayStart() }}</time>
                            </dd>
                        </div>
                        <div>
                            <dt class="text-muted-color">{{ profile().labels.authoredStart }}</dt>
                            <dd>
                                <time dir="ltr" [attr.datetime]="surveyStart">{{ surveyStart }}</time>
                            </dd>
                        </div>
                    </dl>
                </gantt-demo-disclosure>
            </div>
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LocalizationDemo {
    readonly locales = locales;
    readonly surveyStart = surveyStart;
    readonly locale = signal('en-US');
    readonly zone = signal('UTC');
    readonly profile = computed(() => locales.find(({ value }) => value === this.locale()) ?? locales[0]!);
    readonly direction = computed(() => this.profile().direction ?? 'ltr');
    readonly firstWeekday = computed(() => new Intl.DateTimeFormat(this.locale(), { weekday: 'long', timeZone: 'UTC' }).format(monday + (this.profile().firstDay - 1) * day));
    readonly displayStart = computed(() => new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium', timeStyle: 'short', timeZone: this.zone() }).format(new Date(surveyStart)));
    readonly model = computed(() => {
        const { survey, report } = this.profile().labels;
        const created = createGanttModel({
            id: 'localized-plan',
            projects: [{ id: 'field', name: survey, zone: 'UTC', anchor: '2026-11-16T00:00:00Z', calendarId: 'continuous' }],
            calendars: [{ id: 'continuous', name: 'Continuous', zone: 'UTC', week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: [{ start: '00:00:00', end: '00:00:00', endDay: 1 }] })) }],
            tasks: [
                { id: 'survey', name: survey, mode: 'manual', start: surveyStart, finish: '2026-11-17T16:00:00Z' },
                { id: 'report', name: report, mode: 'manual', start: '2026-11-17T20:00:00Z', finish: '2026-11-19T14:00:00Z' }
            ],
            dependencies: [
                {
                    id: 'survey-report',
                    projectId: 'field',
                    from: { projectId: 'field', taskId: 'survey' },
                    to: { projectId: 'field', taskId: 'report' },
                    type: 'FS',
                    lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
                }
            ]
        });

        if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

        return created.value;
    });
    readonly columns = computed<readonly GanttColumn[]>(() => [
        { id: 'name', header: this.profile().labels.task, width: 132, value: { kind: 'builtin', field: 'name' } },
        { id: 'start', header: this.profile().labels.start, width: 152, value: { kind: 'builtin', field: 'start' } }
    ]);
    readonly zones = [
        { label: 'UTC', value: 'UTC' },
        { label: 'Istanbul', value: 'Europe/Istanbul' },
        { label: 'New York', value: 'America/New_York' }
    ];
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_a7b94a } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } }
    ];
}
