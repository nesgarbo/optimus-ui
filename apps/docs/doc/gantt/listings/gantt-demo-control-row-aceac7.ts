import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
    selector: 'gantt-demo-control-row',
    standalone: true,
    template: '<ng-content />',
    styles: [
        \`
            gantt-demo-control-row.gantt-demo-control-row {
                display: flex;
                flex-wrap: wrap;
                align-items: end;
                gap: 0.5rem;
                min-width: 0;
                max-width: 100%;
                --gantt-demo-control-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.375rem) + 2px);
            }
            .gantt-demo-control-row > * {
                min-width: 0;
                max-width: 100%;
            }
            .gantt-demo-control-row :is(p-select, input[pInputText], textarea[pTextarea]) {
                min-width: 0;
                max-width: 100%;
            }
            .gantt-demo-control-row > label {
                display: grid;
                gap: 0.375rem;
                font-size: 0.76rem;
                font-weight: 600;
                color: var(--p-text-muted-color);
            }
            .gantt-demo-control-row > label:has(> :is(p-toggleswitch, p-checkbox)) {
                display: inline-flex;
                flex-direction: row;
                align-items: center;
                align-self: end;
                gap: 0.5rem;
                min-block-size: var(--gantt-demo-control-size);
                cursor: pointer;
            }
            .gantt-demo-control-row > label > :is(p-toggleswitch, p-checkbox) {
                flex-shrink: 0;
            }
            .gantt-demo-control-row > button,
            .gantt-demo-control-row > p-button > button,
            .gantt-demo-control-row > .actions > button {
                max-inline-size: 100%;
                white-space: normal;
                text-align: start;
            }
            .gantt-demo-control-row > [role='status'] {
                align-self: center;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'gantt-demo-control-row' }
})
export class GanttDemoControlRow {}`
};
