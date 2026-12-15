import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Dotpattern } from '@openng/optimus-ui/effects/dotpattern';

@Component({
    selector: 'dotpattern-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Dotpattern],
    template: `
        <app-docptviewer [docs]="docs">
            <p-dotpattern style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Dot Pattern</div>
            </p-dotpattern>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Dotpattern'),
            key: 'Dotpattern'
        }
    ];
}
