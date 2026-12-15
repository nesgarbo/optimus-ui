import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Aurora } from '@openng/optimus-ui/effects/aurora';

@Component({
    selector: 'aurora-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Aurora],
    template: `
        <app-docptviewer [docs]="docs">
            <p-aurora style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Aurora</div>
            </p-aurora>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Aurora'),
            key: 'Aurora'
        }
    ];
}
