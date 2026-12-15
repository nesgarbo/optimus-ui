import { AppDocPtTable } from '@/components/doc/app.docpttable';
import { AppDocSection } from '@/components/doc/app.docsection';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { getGaugePTOptions } from './ptoptions';
import { PTViewer } from './PTViewer';

@Component({
    selector: 'gauges-pt-component',
    standalone: true,
    imports: [CommonModule, AppDocSection],
    template: `<div class="doc-main">
        <div class="doc-intro">
            <h1>Gauges Pass Through</h1>
        </div>
        <app-docsection [docs]="docs" />
    </div>`
})
export class PTComponent {
    docs = [
        {
            id: 'pt.viewer',
            label: 'Viewer',
            component: PTViewer
        },
        {
            id: 'pt.doc.circulargauge',
            label: 'CircularGauge PT Options',
            component: AppDocPtTable,
            data: getGaugePTOptions()
        },
        {
            id: 'pt.doc.lineargauge',
            label: 'LinearGauge PT Options',
            component: AppDocPtTable,
            data: getGaugePTOptions()
        }
    ];
}
