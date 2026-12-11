import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { Directive, ElementRef, afterNextRender, inject, input, output } from '@angular/core';

@Directive({
    selector: 'form[ganttDemoInlineEditor]',
    host: { '(keydown)': 'guardDismiss($event)' }
})
export class GanttDemoInlineEditor {
    readonly dismissible = input(true);
    readonly opened = output<void>();

    constructor() {
        const form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;

        afterNextRender(() => {
            this.opened.emit();
            form.querySelector<HTMLElement>('input:enabled')?.focus();
        });
    }

    protected guardDismiss(event: KeyboardEvent): void {
        if (event.key === 'Escape' && !this.dismissible()) event.preventDefault();
    }
}`
};
