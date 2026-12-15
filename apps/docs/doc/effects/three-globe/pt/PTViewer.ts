import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ThreeGlobe } from '@openng/optimus-ui/effects/three-globe';

@Component({
    selector: 'three-globe-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ThreeGlobe],
    template: `
        <app-docptviewer [docs]="docs">
            <p-three-globe style="width: 12rem" />
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('ThreeGlobe'),
            key: 'ThreeGlobe'
        }
    ];
}
