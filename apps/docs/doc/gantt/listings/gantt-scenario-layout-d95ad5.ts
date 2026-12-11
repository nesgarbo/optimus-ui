import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { Directive, signal } from '@angular/core';

@Directive({
    selector: 'p-gantt-root[scenarioLayout]',
    standalone: true,
    host: { style: 'contain: inline-size; min-inline-size: 0; inline-size: 100%' },
    exportAs: 'scenarioLayout'
})
export class ScenarioLayout {
    readonly scale = signal<'day' | 'week' | 'month'>('day');
}`
};
