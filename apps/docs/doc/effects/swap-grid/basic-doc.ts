import { Component } from '@angular/core';
import { SwapGrid, SwapItem } from '@openng/optimus-ui/effects/swap-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'swap-grid-basic-doc',
    standalone: true,
    imports: [SwapGrid, SwapItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Mark each cell with <i>pSwapItem</i>. Drag a cell over another to swap them; the rest glide into place. With the keyboard, focus a cell, press Space to grab it, move it with the arrow keys, and Space again to drop it. The DOM order
                follows the visual order after each move, so Tab and screen readers match what you see. On touch, press and hold a cell to drag it; the page still scrolls when you swipe on it.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-swap-grid>
                @for (c of cards; track c) {
                    <div [pSwapItem]="c" class="flex h-28 items-center justify-center rounded-lg border border-surface bg-surface-0 dark:bg-surface-900">Card {{ c }}</div>
                }
            </p-swap-grid>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SwapGridBasicDoc {
    cards = ['A', 'B', 'C', 'D', 'E', 'F'];

    code = {
        html: `<p-swap-grid>
    @for (c of cards; track c) {
        <div [pSwapItem]="c" class="flex h-28 items-center justify-center rounded-lg border border-surface bg-surface-0 dark:bg-surface-900">Card {{ c }}</div>
    }
</p-swap-grid>`
    };
}
