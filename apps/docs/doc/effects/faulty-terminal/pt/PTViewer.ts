import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FaultyTerminal } from '@openng/optimus-ui/effects/faulty-terminal';

@Component({
    selector: 'faulty-terminal-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, FaultyTerminal],
    template: `
        <app-docptviewer [docs]="docs">
            <p-faulty-terminal style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Faulty Terminal</div></p-faulty-terminal>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('FaultyTerminal'),
            key: 'FaultyTerminal'
        }
    ];
}
