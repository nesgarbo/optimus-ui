import { AppDocPtTable } from '@/components/doc/app.docpttable';
import { getPTOptions } from '@/components/doc/app.docptviewer';
import { AppDocSection } from '@/components/doc/app.docsection';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { getEditorPartPTOptions, PTViewer } from './PTViewer';

@Component({
    selector: 'editor-pt-component',
    standalone: true,
    imports: [CommonModule, AppDocSection],
    template: `<div class="doc-main">
        <div class="doc-intro">
            <h1>Editor Pass Through</h1>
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
            id: 'pt.doc.editor',
            label: 'Editor PT Options',
            component: AppDocPtTable,
            data: getPTOptions('Editor')
        },
        {
            id: 'pt.doc.editorpart',
            label: 'Editor Part PT Options',
            component: AppDocPtTable,
            data: getEditorPartPTOptions()
        }
    ];
}
