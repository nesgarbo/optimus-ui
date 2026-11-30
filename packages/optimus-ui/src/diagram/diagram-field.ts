import { booleanAttribute, computed, Directive, effect, ElementRef, inject, input, untracked } from '@angular/core';
import { DIAGRAM_CONTEXT, DIAGRAM_NODE_CONTEXT } from './context';
import { DIAGRAM_VIEWPORT } from './diagram-internal';

/**
 * Edits one saved data field of the node it sits in, with a native input or textarea. Focus opens a content draft, typing updates it, blur
 * finishes it as one undoable edit, Enter finishes a single-line input and Escape cancels. IME composition keeps its keys.
 * Either `readonly` or `readOnly` makes the field read-only, and so does the editor policy.
 *
 * @group Components
 */
@Directive({
    selector: 'input[pDiagramField], textarea[pDiagramField]',
    standalone: true,
    host: {
        'data-diagram-interactive': '',
        '[attr.data-diagram-field]': 'pDiagramField()',
        '[attr.readonly]': 'blocked() ? "" : null',
        '(focus)': 'onFocus()',
        '(input)': 'onInput()',
        '(blur)': 'onBlur()',
        '(keydown)': 'onKey($any($event))',
        '(compositionstart)': 'composing = true',
        '(compositionend)': 'composing = false'
    }
})
export class DiagramField {
    /**
     * The key of `node.data` this field edits.
     * @group Props
     */
    readonly pDiagramField = input.required<string>();
    /**
     * Makes the field read-only. It combines with `readOnly` and the editor policy.
     * @group Props
     */
    readonly readonly = input(false, { transform: booleanAttribute });
    /**
     * Makes the field read-only. It combines with `readonly` and the editor policy.
     * @group Props
     */
    readonly readOnly = input(false, { transform: booleanAttribute });

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    private readonly node = inject(DIAGRAM_NODE_CONTEXT);
    private readonly viewport = inject(DIAGRAM_VIEWPORT, { optional: true });
    private readonly element = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;
    private active = false;
    /** @internal */
    composing = false;

    private readonly saved = computed(() => {
        const value = this.node.node().data?.[this.pDiagramField()];

        return value === undefined || value === null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    });

    /** Read-only through the inputs or through the policy of the editor. */
    protected readonly blocked = computed(() => {
        if (this.readonly() || this.readOnly()) return true;

        this.viewport?.policyVersion();
        this.ctx.interaction();

        const ownerId = this.node.node().id;

        return !this.ctx.session().content.availability({ kind: 'data', ownerId, changes: { [this.pDiagramField()]: this.saved() } }).available;
    });

    constructor() {
        // The saved value is what the field shows, except while a draft is open.
        effect(() => {
            const value = this.saved();

            untracked(() => {
                if (!this.active && this.element.value !== value) this.element.value = value;
            });
        });
    }

    private command(): { kind: 'data'; ownerId: string; changes: Record<string, string> } {
        return { kind: 'data', ownerId: this.node.node().id, changes: { [this.pDiagramField()]: this.element.value } };
    }

    protected onFocus(): void {
        if (this.blocked() || this.active) return;

        this.active = this.ctx.session().content.begin(this.command() as never).status === 'editing';
    }

    protected onInput(): void {
        if (this.blocked()) return;

        const content = this.ctx.session().content;

        if (!this.active) this.active = content.begin(this.command() as never).status === 'editing';
        else content.update(this.command() as never);
    }

    protected onBlur(): void {
        this.finish();
    }

    private finish(): void {
        if (!this.active) return;

        this.active = false;
        this.ctx.session().content.update(this.command() as never);
        this.ctx.session().content.finish();

        // A rejected edit leaves the saved value on screen.
        this.element.value = this.saved();
    }

    protected onKey(event: KeyboardEvent): void {
        // The canvas never sees the keys of a native field.
        event.stopPropagation();

        if (event.isComposing || this.composing || event.keyCode === 229) return;

        if (event.key === 'Enter' && this.element instanceof HTMLInputElement) {
            this.finish();
        } else if (event.key === 'Escape' && this.active) {
            event.preventDefault();
            this.active = false;
            this.ctx.session().content.cancel();
            this.element.value = this.saved();
        }
    }
}
