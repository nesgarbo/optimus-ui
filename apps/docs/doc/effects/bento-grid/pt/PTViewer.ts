import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { BentoGrid, BentoItem } from '@openng/optimus-ui/effects/bento-grid';

@Component({
    selector: 'bento-grid-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, BentoGrid, BentoItem],
    template: `
        <app-docptviewer [docs]="docs">
            <p-bento-grid [columns]="2" rowHeight="8rem"
                ><p-bento-item
                    ><div pBentoBg class="h-full w-full bg-surface-100 dark:bg-surface-800"></div>
                    <span class="font-medium">Tile one</span></p-bento-item
                ><p-bento-item><span class="font-medium">Tile two</span></p-bento-item></p-bento-grid
            >
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('BentoGrid'),
            key: 'BentoGrid'
        },
        {
            data: getPTOptions('BentoItem'),
            key: 'BentoItem'
        }
    ];
}
