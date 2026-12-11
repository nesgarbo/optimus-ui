import { Component } from '@angular/core';
import { createGanttModel, type GanttDiagnostic } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';

@Component({
    selector: 'app-first-gantt-plan',
    imports: [GanttModule],
    standalone: true,
    template: `
        <p-gantt-root [value]="model" projectId="delivery" [readOnly]="true" style="height: 20rem" [showDefaultDiagnostics]="false">
            <p-gantt-workspace>
                <p-gantt-grid label="Delivery tasks" />
                <p-gantt-timeline label="Delivery timeline" />
            </p-gantt-workspace>
            <p-gantt-diagnostics>
                <p
                    *pGanttDiagnosticsDef="let panel"
                    role="status"
                    [title]="summary(panel.diagnostics)"
                    style="block-size: 2.75rem; margin: 0; padding-inline: 1rem; overflow: hidden; line-height: 2.75rem; white-space: nowrap; text-overflow: ellipsis"
                >
                    {{ summary(panel.diagnostics) }}
                </p>
            </p-gantt-diagnostics>
        </p-gantt-root>
    `
})
export class RuntimeFirstPlanDemo {
    readonly model = (() => {
        const result = createGanttModel({
            projects: [{ id: 'delivery', name: 'Delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
            tasks: [{ id: 'design', name: 'Design', duration: { value: 1, unit: 'day' } }]
        });

        if (!result.ok) throw new Error(result.diagnostics.map((issue) => issue.message).join(' '));

        return result.value;
    })();

    /** One line: the first diagnostic, with a count of the rest. */
    summary(diagnostics: readonly GanttDiagnostic[]): string {
        const [first] = diagnostics;

        if (!first) return '';

        return diagnostics.length > 1 ? `${first.message} (+${diagnostics.length - 1} more)` : first.message;
    }
}
