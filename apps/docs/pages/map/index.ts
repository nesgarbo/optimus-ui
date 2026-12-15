import { Component } from '@angular/core';
import { usePageStyle } from '@/utils/page-style';
import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/map/accessibility-doc';
import { BasicDoc } from '@/doc/map/basic-doc';
import { ImportDoc } from '@/doc/map/import-doc';
import { LayersDoc } from '@/doc/map/layers-doc';
import { PTComponent } from '@/doc/map/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Map Component - Optimus UI"
        header="Map"
        description="Map shows an interactive map with markers, popups and GeoJSON layers, on top of MapLibre GL."
        [docs]="docs"
        [apiDocs]="['Map', 'MapMarker', 'MapLayer']"
        [ptDocs]="ptComponent"
        themeDocs="map"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class MapDemo {
    constructor() {
        usePageStyle('maplibre-gl.css');
    }

    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'layers', label: 'Layers', component: LayersDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];

    ptComponent = PTComponent;
}
