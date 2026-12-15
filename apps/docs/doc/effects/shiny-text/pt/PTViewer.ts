import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ShinyText } from '@openng/optimus-ui/effects/shiny-text';

@Component({
    selector: 'shiny-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ShinyText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-shiny-text text="Shiny text" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('ShinyText'),
            key: 'ShinyText'
        }
    ];
}
