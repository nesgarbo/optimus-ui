import { ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { BlockEditorMessages } from '@openng/optimus-ui/types/blockeditor';

/**
 * What shows by the block under the pointer: a button that adds a block below it, and a grip to drag it by or to open its menu.
 * The pointer events of the grip go to the editor, which knows the blocks.
 *
 * @group Components
 */
@Component({
    selector: 'p-blockeditor-handles',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        <p-button icon="pi pi-plus" severity="secondary" [text]="true" [rounded]="true" size="small" [ariaLabel]="text().addBlock" [pTooltip]="text().addBlock" tooltipPosition="top" (onClick)="add.emit()" />
        <p-button
            severity="secondary"
            [text]="true"
            [rounded]="true"
            size="small"
            styleClass="p-blockeditor-grip"
            [ariaLabel]="text().dragHandle"
            [pTooltip]="text().dragHandle"
            tooltipPosition="top"
            [pt]="{ root: { 'aria-haspopup': 'menu', 'aria-expanded': String(menuOpen()) } }"
            (pointerdown)="gripDown.emit($event)"
            (pointermove)="gripMove.emit($event)"
            (pointerup)="gripUp.emit($event)"
            (pointercancel)="gripUp.emit($event)"
            (keydown)="gripKey.emit($event)"
        >
            <ng-template #icon>
                <svg class="p-blockeditor-grip-icon" viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" focusable="false">
                    <circle cx="2.5" cy="3" r="1.25" />
                    <circle cx="7.5" cy="3" r="1.25" />
                    <circle cx="2.5" cy="8" r="1.25" />
                    <circle cx="7.5" cy="8" r="1.25" />
                    <circle cx="2.5" cy="13" r="1.25" />
                    <circle cx="7.5" cy="13" r="1.25" />
                </svg>
            </ng-template>
        </p-button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-blockeditor-handles',
        role: 'group',
        '[style.top.px]': 'y()',
        '(mousedown)': '$event.preventDefault()'
    }
})
export class BlockEditorHandles {
    readonly text = input.required<BlockEditorMessages>();
    /** Where the handles are, from the top of the editor. */
    readonly y = input(0);
    readonly menuOpen = input(false);

    readonly add = output<void>();
    readonly gripDown = output<PointerEvent>();
    readonly gripMove = output<PointerEvent>();
    readonly gripUp = output<PointerEvent>();
    readonly gripKey = output<KeyboardEvent>();

    protected readonly String = String;
}
