import { computed, Directive, ElementRef, inject, input } from '@angular/core';
import type { DiagramCommandRegistry, DiagramCommandState } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';

/**
 * Runs a command of the root, by ID, when the element is clicked. The native disabled state, `aria-disabled` and a title with the reason
 * come from the current state of the command, so an unavailable action says why.
 *
 * @group Components
 */
@Directive({
    selector: '[pDiagramCommand]',
    exportAs: 'pDiagramCommand',
    standalone: true,
    host: {
        '[attr.disabled]': 'native && !context().available ? "" : null',
        '[attr.aria-disabled]': '!context().available ? "true" : null',
        '[attr.title]': '!context().available && context().reason ? context().reason : null',
        '[attr.data-command-id]': 'pDiagramCommand()',
        '(click)': 'onClick($event)'
    }
})
export class DiagramCommandButton {
    /**
     * The ID of the command: a built-in one such as `undo`, `delete` or `fit`, or one the root registers.
     * @group Props
     */
    readonly pDiagramCommand = input.required<string>();

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    /** @internal */
    protected readonly native = this.element instanceof HTMLButtonElement;

    /** The state of the command: label, availability, the reason it is not available and its shortcut. */
    readonly context = computed<DiagramCommandState>(() => {
        // Selection, history and policy all move with these.
        this.ctx.interaction();
        this.ctx.model();

        return this.ctx.session().commands.state(this.pDiagramCommand());
    });

    /** Runs the command through its editor and policy. */
    readonly execute = (): ReturnType<DiagramCommandRegistry['execute']> => this.ctx.session().commands.execute(this.pDiagramCommand());

    protected onClick(event: Event): void {
        if (!this.context().available) {
            event.preventDefault();

            return;
        }

        this.execute();
    }
}
