import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `/** Shared PrimeNG Popover options for Gantt demos: keep the gutter gap, hide the caret. */
export const ganttDemoPopoverStyleClass = 'gantt-demo-popover';

/** Documented Popover \`dt\` tokens. \`gutter\` is both the trigger gap and the arrow size; the arrow is hidden in CSS. */
export const ganttDemoPopoverDt = { gutter: '10px' } as const;

export const ganttDemoPopoverStyles = \`
    .gantt-demo-popover::before,
    .gantt-demo-popover::after {
        display: none;
    }
\`;`
};
