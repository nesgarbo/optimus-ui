import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Gridpattern } from '@openng/optimus-ui/effects/gridpattern';

@Component({
    selector: 'gridpattern-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Gridpattern],
    template: `
        <app-docptviewer [docs]="docs">
            <p-gridpattern style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Grid Pattern</div>
            </p-gridpattern>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Gridpattern'),
            key: 'Gridpattern'
        }
    ];
}
