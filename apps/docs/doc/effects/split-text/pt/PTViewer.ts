import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SplitText } from '@openng/optimus-ui/effects/split-text';

@Component({
    selector: 'split-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, SplitText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-split-text text="Split text" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('SplitText'),
            key: 'SplitText'
        }
    ];
}
