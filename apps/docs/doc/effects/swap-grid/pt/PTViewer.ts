import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SwapGrid, SwapItem } from '@openng/optimus-ui/effects/swap-grid';

@Component({
    selector: 'swap-grid-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, SwapGrid, SwapItem],
    template: `
        <app-docptviewer [docs]="docs">
            <p-swap-grid
                ><div pSwapItem="A" class="flex h-16 items-center justify-center border border-surface">A</div>
                <div pSwapItem="B" class="flex h-16 items-center justify-center border border-surface">B</div>
                <div pSwapItem="C" class="flex h-16 items-center justify-center border border-surface">C</div></p-swap-grid
            >
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('SwapGrid'),
            key: 'SwapGrid'
        },
        {
            data: getPTOptions('SwapItem'),
            key: 'SwapItem'
        }
    ];
}
