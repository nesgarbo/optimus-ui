import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GradientText } from '@openng/optimus-ui/effects/gradient-text';

@Component({
    selector: 'gradient-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, GradientText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-gradient-text text="Gradient text" class="text-3xl font-bold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('GradientText'),
            key: 'GradientText'
        }
    ];
}
