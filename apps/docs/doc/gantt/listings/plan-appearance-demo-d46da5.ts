import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { type GanttColumn } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { siteDeliveryPlan } from '@/doc/gantt/shared/SiteDeliveryPlan';

@Component({
    selector: 'plan-appearance-demo',
    imports: [GanttDemoControls, ScenarioLayout, ButtonDirective, GanttModule],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Template selection">
            <button pButton type="button" size="small" severity="secondary" [outlined]="true" [attr.aria-pressed]="milestoneTemplate()" (click)="milestoneTemplate.set(!milestoneTemplate())">Milestone template</button>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout [value]="model" projectId="delivery" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="44">
            <span *pGanttTaskbarDef="let bar" class="fallback-label">{{ bar.task.name }}</span>
            @if (milestoneTemplate()) {
                <span *pGanttTaskbarDef="'milestone'; shell: 'none'" class="approval-mark" aria-hidden="true"></span>
            }
            <p-gantt-workspace>
                <p-gantt-grid label="Site delivery work items" />
                <p-gantt-timeline label="Site delivery templates" [cellWidth]="111" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        button[aria-pressed='true'] {
            background: var(--p-highlight-background);
            color: var(--p-highlight-color);
        }
        .fallback-label {
            font-weight: 600;
        }
        .approval-mark {
            display: grid;
            place-items: center;
            inline-size: 100%;
            block-size: 100%;
            pointer-events: none;
        }
        .approval-mark::before {
            content: '';
            inline-size: min(0.875rem, 75%);
            aspect-ratio: 1;
            border: 3px solid color-mix(in srgb, var(--p-primary-color) 55%, var(--p-text-color));
            border-radius: 50%;
            background: var(--p-content-background);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlanAppearanceDemo {
    readonly model = siteDeliveryPlan;
    readonly milestoneTemplate = signal(true);
    readonly columns = [{ id: 'task', header: 'Work item', width: 126, value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
}`
};
