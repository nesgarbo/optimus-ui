import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoControlRow } from '@/doc/gantt/shared/GanttDemoControlRow';

@Component({
    selector: 'gantt-demo-controls',
    imports: [GanttDemoControlRow],
    standalone: true,
    template: \`<gantt-demo-control-row role="group" [attr.aria-label]="label()"><ng-content /></gantt-demo-control-row>\`,
    styles: [
        \`
            gantt-demo-controls {
                display: block;
                box-sizing: border-box;
                min-inline-size: 0;
                inline-size: 100%;
                padding: 1rem;
                color: var(--p-text-color);
            }
            :is(gantt-demo-controls, gantt-plan-controls):has(+ p-gantt-root[scenarioLayout]) {
                border-block-end: 1px solid var(--p-content-border-color);
            }
            :is(gantt-demo-controls, gantt-plan-controls) + p-gantt-root[scenarioLayout] {
                border-block-start: 0;
                border-start-start-radius: 0;
                border-start-end-radius: 0;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class GanttDemoControls {
    readonly label = input.required<string>();
}

let scaleId = 0;

@Component({
    selector: 'gantt-demo-scale',
    imports: [FormsModule, SelectButton],
    standalone: true,
    template: \`<div class="flex flex-wrap items-center gap-2">
        <span [id]="labelId" class="text-xs font-medium text-muted-color">Timescale</span
        ><p-selectbutton class="max-w-full flex-wrap" [ariaLabelledBy]="labelId" [options]="options" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="scale()" (ngModelChange)="scale.set($event)" />
    </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0' }
})
export class GanttDemoScale {
    readonly scale = model<'day' | 'week' | 'month'>('day');
    readonly labelId = \`gantt-demo-scale-\${++scaleId}\`;
    readonly options = [
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' }
    ];
}`
};
