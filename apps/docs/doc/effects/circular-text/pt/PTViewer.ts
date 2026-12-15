import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { CircularText } from '@openng/optimus-ui/effects/circular-text';

@Component({
    selector: 'circular-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, CircularText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-circular-text text="Circular text • Circular text • " size="8rem" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('CircularText'),
            key: 'CircularText'
        }
    ];
}
