import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Lamp } from '@openng/optimus-ui/effects/lamp';

@Component({
    selector: 'lamp-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Lamp],
    template: `
        <app-docptviewer [docs]="docs">
            <p-lamp style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Lamp</div>
            </p-lamp>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Lamp'),
            key: 'Lamp'
        }
    ];
}
