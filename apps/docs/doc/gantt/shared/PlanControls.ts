import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';

@Component({
    selector: 'gantt-plan-controls',
    imports: [GanttDemoControls, GanttDemoScale],
    template: `
        <gantt-demo-controls [label]="label()">
            <gantt-demo-scale [(scale)]="scale" />
            <ng-content />
        </gantt-demo-controls>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block' }
})
export class PlanControls {
    readonly label = input.required<string>();
    readonly scale = model<'day' | 'week' | 'month'>('day');
}
