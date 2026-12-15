import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { NumberTicker } from '@openng/optimus-ui/effects/number-ticker';

@Component({
    selector: 'number-ticker-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, NumberTicker],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-number-ticker [value]="1234" class="text-4xl font-bold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('NumberTicker'),
            key: 'NumberTicker'
        }
    ];
}
