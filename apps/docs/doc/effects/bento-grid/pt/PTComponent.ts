import { AppDocPtTable } from '@/components/doc/app.docpttable';
import { getPTOptions } from '@/components/doc/app.docptviewer';
import { AppDocSection } from '@/components/doc/app.docsection';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { PTViewer } from './PTViewer';

@Component({
    selector: 'bento-grid-pt-component',
    standalone: true,
    imports: [CommonModule, AppDocSection],
    template: `<div class="doc-main">
        <div class="doc-intro">
            <h1>Bento Grid Pass Through</h1>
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
            id: 'pt.doc.bentogrid',
            label: 'BentoGrid PT Options',
            component: AppDocPtTable,
            data: getPTOptions('BentoGrid')
        },
        {
            id: 'pt.doc.bentoitem',
            label: 'BentoItem PT Options',
            component: AppDocPtTable,
            data: getPTOptions('BentoItem')
        }
    ];
}
