import { Component, signal } from '@angular/core';
import { SwapGrid, SwapItem } from '@openng/optimus-ui/effects/swap-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'swap-grid-order-doc',
    standalone: true,
    imports: [SwapGrid, SwapItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Bind <i>[(order)]</i> to read or restore the arrangement. In <i>drop</i> mode the swap happens on release and the target is highlighted.</p>
        </app-docsectiontext>
        <div class="card">
            <p-swap-grid swapMode="drop" [(order)]="order">
                @for (c of cards; track c) {
                    <div [pSwapItem]="c" class="flex h-28 items-center justify-center rounded-lg border border-surface bg-surface-0 dark:bg-surface-900">Card {{ c }}</div>
                }
            </p-swap-grid>
            <p class="mb-0">Order: {{ order().join(', ') }}</p>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SwapGridOrderDoc {
    cards = ['A', 'B', 'C', 'D', 'E', 'F'];
    order = signal<string[]>(['F', 'E', 'D', 'C', 'B', 'A']);

    code = {
        html: `<p-swap-grid swapMode="drop" [(order)]="order">
    @for (c of cards; track c) {
        <div [pSwapItem]="c" class="flex h-28 items-center justify-center rounded-lg border border-surface bg-surface-0 dark:bg-surface-900">Card {{ c }}</div>
    }
</p-swap-grid>`
    };
}
