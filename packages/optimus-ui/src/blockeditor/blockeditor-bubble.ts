import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, model, output, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DividerModule } from '@openng/optimus-ui/divider';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { BlockEditorMessages } from '@openng/optimus-ui/types/blockeditor';
import type { BlockMarkName, BlockMarkState } from './blockeditor-commands';

/**
 * The toolbar that opens over a selection: bold, italic, underline, strike, code and a link. The focus stays in the document when a
 * button is pressed; it goes to the field of the link while that is open.
 *
 * @group Components
 */
@Component({
    selector: 'p-blockeditor-bubble',
    standalone: true,
    imports: [ButtonModule, DividerModule, InputText, Tooltip],
    template: `
        @if (linking()) {
            <input
                #linkInput
                pInputText
                pSize="small"
                type="url"
                class="p-blockeditor-link-input"
                [attr.placeholder]="text().linkPlaceholder"
                [attr.aria-label]="text().linkAddress"
                [value]="address()"
                (input)="address.set($any($event.target).value)"
                (keydown)="onLinkKey($event)"
            />
            <p-button icon="pi pi-check" severity="secondary" [text]="true" [rounded]="true" size="small" [ariaLabel]="text().apply" [pTooltip]="text().apply" tooltipPosition="bottom" (onClick)="submit()" />
            @if (marks().link) {
                <p-button icon="pi pi-trash" severity="secondary" [text]="true" [rounded]="true" size="small" [ariaLabel]="text().remove" [pTooltip]="text().remove" tooltipPosition="bottom" (onClick)="remove.emit()" />
            }
        } @else {
            @for (button of buttons; track button.name) {
                <p-button
                    [label]="button.label"
                    [icon]="button.icon"
                    severity="secondary"
                    [text]="true"
                    size="small"
                    [rounded]="true"
                    [styleClass]="'p-blockeditor-bubble-button ' + button.styleClass + (marks()[button.name] ? ' p-blockeditor-bubble-button-active' : '')"
                    [ariaLabel]="text()[button.message]"
                    [pTooltip]="text()[button.message]"
                    tooltipPosition="top"
                    [pt]="pressed()[button.name]"
                    (onClick)="toggle.emit($any(button.name))"
                />
                @if (button.name === 'code') {
                    <p-divider layout="vertical" styleClass="p-blockeditor-bubble-divider" />
                }
            }
            <p-button
                icon="pi pi-link"
                severity="secondary"
                [text]="true"
                size="small"
                [rounded]="true"
                [styleClass]="'p-blockeditor-bubble-button' + (marks().link ? ' p-blockeditor-bubble-button-active' : '')"
                [ariaLabel]="text().link"
                [pTooltip]="text().link"
                tooltipPosition="top"
                [pt]="pressed()['link']"
                (onClick)="startLink.emit()"
            />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-blockeditor-bubble',
        role: 'toolbar',
        '[attr.aria-label]': 'text().format',
        '[attr.data-placement]': 'placement()',
        '[style.left.px]': 'x()',
        '[style.top.px]': 'y()',
        '(mousedown)': 'keepFocus($event)'
    }
})
export class BlockEditorBubble {
    private readonly linkInput = viewChild<ElementRef<HTMLInputElement>>('linkInput');

    readonly text = input.required<BlockEditorMessages>();
    readonly marks = input.required<BlockMarkState>();
    readonly x = input(0);
    readonly y = input(0);
    readonly placement = input<'top' | 'bottom'>('top');
    /** `true` while the field of the link is open. */
    readonly linking = model(false);
    /** The address the field of the link starts with. */
    readonly href = input('');

    readonly toggle = output<BlockMarkName>();
    readonly startLink = output<void>();
    readonly apply = output<string>();
    readonly remove = output<void>();
    readonly cancel = output<void>();

    protected readonly address = signal('');

    protected readonly buttons: { name: BlockMarkName; label?: string; icon?: string; message: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code'; styleClass: string }[] = [
        { name: 'bold', label: 'B', message: 'bold', styleClass: 'p-blockeditor-bubble-bold' },
        { name: 'italic', label: 'I', message: 'italic', styleClass: 'p-blockeditor-bubble-italic' },
        { name: 'underline', label: 'U', message: 'underline', styleClass: 'p-blockeditor-bubble-underline' },
        { name: 'strike', label: 'S', message: 'strikethrough', styleClass: 'p-blockeditor-bubble-strike' },
        { name: 'code', icon: 'pi pi-code', message: 'code', styleClass: '' }
    ];

    /** `aria-pressed` goes on the button inside the component, which is the element a screen reader reaches. */
    protected readonly pressed = computed(() => {
        const marks = this.marks();
        const entry = (on: boolean) => ({ root: { 'aria-pressed': String(on) } });

        return { bold: entry(marks.bold), italic: entry(marks.italic), underline: entry(marks.underline), strike: entry(marks.strike), code: entry(marks.code), link: entry(marks.link) };
    });

    private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

    constructor() {
        effect(() => {
            if (!this.linking()) return;

            untracked(() => this.address.set(this.href()));

            const input = this.linkInput();

            // The field takes the focus when it opens.
            if (input) untracked(() => queueMicrotask(() => input.nativeElement.focus()));
        });
    }

    protected submit(): void {
        this.apply.emit(this.address());
    }

    protected onLinkKey(event: KeyboardEvent): void {
        if (event.key === 'Enter') {
            event.preventDefault();
            this.submit();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.cancel.emit();
        }
    }

    protected keepFocus(event: MouseEvent): void {
        // The editor keeps the focus when a button is pressed, but the field of the link has to be able to take it.
        if (!(event.target as HTMLElement).closest('input') && this.el.nativeElement.contains(event.target as Node)) event.preventDefault();
    }
}
