import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { PlanStyleDemo } from '../../demos/reference-theming-plan-style-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttScenarioLayout_1e0d32 } from '../features-d1-listings';

@Component({
    selector: 'gantt-reference-theming-custom-theme-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PlanStyleDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <strong>Harbor</strong> or <strong>Ledger</strong> to apply a complete local theme to one chart. Use the showcase color switcher to compare the themes in light and dark. The pinned November 16 reference makes the timeline
                marker visible in each theme. Choose <strong>Aura</strong> to return to the theme mapping.
            </p>
        </app-docsectiontext>
        <div class="card">
            <plan-style-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">PlanStyleDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttReferenceThemingCustomThemeDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createGanttModel, type GanttColumn, type GanttInstant } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

type Theme = 'aura' | 'harbor' | 'ledger';

const projectId = 'pier-4';
const anchor: GanttInstant = '2026-11-16T08:00:00Z';
const after = (id: string, from: string, to: string) => ({
    id,
    projectId,
    from: { projectId, taskId: from },
    to: { projectId, taskId: to },
    type: 'FS' as const,
    lag: { kind: 'duration' as const, value: { value: 0, unit: 'hour' as const }, sign: 1 as const, calendar: { kind: 'successor' as const } }
});

const created = createGanttModel({
    id: 'pier-4-crane-refit',
    projects: [{ id: projectId, name: 'Pier 4 crane refit', zone: 'UTC', anchor, settings: { horizon: { start: '2026-11-16T00:00:00Z', end: '2026-11-30T00:00:00Z' } } }],
    tasks: [
        { id: 'strip', name: 'Strip down', kind: 'summary' },
        { id: 'isolate', name: 'Isolate shore power', parentId: 'strip', duration: { value: 9, unit: 'hour' }, completion: { physical: '1' } },
        { id: 'spreader', name: 'Remove spreader', parentId: 'strip', duration: { value: 18, unit: 'hour' }, completion: { physical: '0.6' } },
        { id: 'welds', name: 'Inspect boom welds', parentId: 'strip', duration: { value: 18, unit: 'hour' }, completion: { physical: '0.15' } },
        { id: 'rebuild', name: 'Rebuild', kind: 'summary' },
        { id: 'cable', name: 'Replace hoist cable', parentId: 'rebuild', duration: { value: 27, unit: 'hour' } },
        { id: 'load-test', name: 'Load test', parentId: 'rebuild', duration: { value: 9, unit: 'hour' } },
        { id: 'service', name: 'Back in service', parentId: 'rebuild', kind: 'milestone', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [
        after('isolate-spreader', 'isolate', 'spreader'),
        after('spreader-welds', 'spreader', 'welds'),
        after('welds-cable', 'welds', 'cable'),
        after('cable-load-test', 'cable', 'load-test'),
        after('load-test-service', 'load-test', 'service')
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const refit = created.value;

@Component({
    selector: 'plan-style-demo',
    imports: [FormsModule, GanttModule, SelectButton, GanttDemoControls, ScenarioLayout],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Chart theme">
            <p-selectbutton ariaLabel="Chart theme" [options]="themes" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="theme()" (ngModelChange)="theme.set($event)" size="small" />
        </gantt-demo-controls>
        <p-gantt-root
            scenarioLayout
            [class.harbor-theme]="theme() === 'harbor'"
            [class.ledger-theme]="theme() === 'ledger'"
            [value]="plan"
            [projectId]="projectId"
            [referenceInstant]="anchor"
            [columns]="columns"
            [showDefaultDiagnostics]="false"
            [rowHeight]="40"
        >
            <p-gantt-workspace>
                <p-gantt-grid label="Refit work packages" />
                <p-gantt-timeline label="Refit schedule" [cellWidth]="64" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        p-gantt-root.harbor-theme {
            color-scheme: light;
            --p-gantt-background: light-dark(var(--p-sky-50), var(--p-sky-950));
            --p-gantt-color: light-dark(var(--p-sky-950), var(--p-sky-100));
            --p-gantt-muted-color: light-dark(var(--p-sky-700), var(--p-sky-300));
            --p-gantt-border-color: light-dark(var(--p-sky-200), var(--p-sky-800));
            --p-gantt-border-radius: 0.5rem;
            --p-gantt-header-background: light-dark(var(--p-sky-100), var(--p-sky-900));
            --p-gantt-nonworking-background: repeating-linear-gradient(135deg, light-dark(color-mix(in srgb, var(--p-sky-900) 8%, transparent), color-mix(in srgb, var(--p-sky-100) 7%, transparent)) 0 1px, transparent 1px 7px);
            --p-gantt-today-color: light-dark(var(--p-orange-600), var(--p-orange-400));
            --p-gantt-task-radius: 3px;
            --p-gantt-dependency-color: var(--p-gantt-milestone-background);
            --p-gantt-task-background: light-dark(var(--p-teal-700), var(--p-teal-300));
            --p-gantt-task-color: light-dark(var(--p-teal-50), var(--p-teal-950));
            --p-gantt-progress-background: light-dark(var(--p-teal-900), var(--p-teal-100));
            --p-gantt-summary-background: light-dark(var(--p-sky-900), var(--p-sky-200));
            --p-gantt-milestone-background: light-dark(var(--p-orange-600), var(--p-orange-400));
            --p-gantt-baseline-color: light-dark(var(--p-orange-600), var(--p-orange-400));
            --p-gantt-selected-background: light-dark(var(--p-teal-100), var(--p-teal-900));
            --p-gantt-focus-color: light-dark(var(--p-orange-600), var(--p-orange-400));
        }
        p-gantt-root.ledger-theme {
            color-scheme: light;
            --p-gantt-background: light-dark(var(--p-amber-50), var(--p-stone-900));
            --p-gantt-color: light-dark(var(--p-stone-800), var(--p-amber-50));
            --p-gantt-muted-color: light-dark(var(--p-stone-500), var(--p-stone-400));
            --p-gantt-border-color: light-dark(var(--p-amber-200), var(--p-stone-700));
            --p-gantt-border-radius: 0.125rem;
            --p-gantt-header-background: light-dark(var(--p-amber-100), var(--p-stone-800));
            --p-gantt-nonworking-background: light-dark(var(--p-amber-100), var(--p-stone-800));
            --p-gantt-today-color: light-dark(var(--p-green-800), var(--p-green-300));
            --p-gantt-task-radius: 0;
            --p-gantt-dependency-color: var(--p-gantt-milestone-background);
            --p-gantt-task-background: light-dark(var(--p-orange-800), var(--p-orange-300));
            --p-gantt-task-color: light-dark(var(--p-amber-50), var(--p-stone-900));
            --p-gantt-progress-background: light-dark(var(--p-orange-950), var(--p-orange-100));
            --p-gantt-summary-background: light-dark(var(--p-stone-800), var(--p-stone-200));
            --p-gantt-milestone-background: light-dark(var(--p-green-800), var(--p-green-300));
            --p-gantt-baseline-color: light-dark(var(--p-green-800), var(--p-green-300));
            --p-gantt-selected-background: light-dark(var(--p-amber-200), var(--p-amber-950));
            --p-gantt-focus-color: light-dark(var(--p-blue-800), var(--p-blue-300));
        }
        .p-dark p-gantt-root:is(.harbor-theme, .ledger-theme) {
            color-scheme: dark;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class PlanStyleDemo {
    readonly plan = refit;
    readonly anchor = anchor;
    readonly projectId = projectId;
    readonly columns = [{ id: 'task', header: 'Work package', width: 188, minWidth: 120, value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    readonly theme = signal<Theme>('harbor');
    readonly themes: { label: string; value: Theme }[] = [
        { label: 'Aura', value: 'aura' },
        { label: 'Harbor', value: 'harbor' },
        { label: 'Ledger', value: 'ledger' }
    ];
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
