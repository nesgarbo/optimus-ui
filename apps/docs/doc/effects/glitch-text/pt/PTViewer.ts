import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GlitchText } from '@openng/optimus-ui/effects/glitch-text';

@Component({
    selector: 'glitch-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, GlitchText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-glitch-text text="GLITCH" class="text-5xl font-black" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('GlitchText'),
            key: 'GlitchText'
        }
    ];
}
