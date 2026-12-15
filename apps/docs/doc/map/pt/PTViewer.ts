import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Map, OSM_MAP_STYLE } from '@openng/optimus-ui/map';

@Component({
    selector: 'map-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Map],
    template: `
        <app-docptviewer [docs]="docs">
            <p-map [center]="[2.35, 48.85]" [zoom]="4" [mapStyle]="style" workerUrl="/maplibre-gl-worker.mjs" style="height: 16rem" />
        </app-docptviewer>
    `
})
export class PTViewer {
    style = OSM_MAP_STYLE;

    docs = [
        {
            data: getPTOptions('Map'),
            key: 'Map'
        }
    ];
}
