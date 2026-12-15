import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ElectricBorder } from '@openng/optimus-ui/effects/electric-border';

@Component({
    selector: 'electric-border-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ElectricBorder],
    template: `
        <app-docptviewer [docs]="docs">
            <p-electric-border class="block rounded-border"><div class="p-8 text-center">Electric Border</div></p-electric-border>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('ElectricBorder'),
            key: 'ElectricBorder'
        }
    ];
}
