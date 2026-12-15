import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { JsonEditor } from '@openng/optimus-ui/jsoneditor';

@Component({
    selector: 'jsoneditor-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, JsonEditor],
    template: `
        <app-docptviewer [docs]="docs">
            <p-jsoneditor [data]="data" mode="tree" [modes]="['code', 'tree']" aria-label="Settings" height="14rem" />
        </app-docptviewer>
    `
})
export class PTViewer {
    data = { name: 'Optimus', enabled: true, tags: ['ui', 'angular'] };

    docs = [
        {
            data: getPTOptions('JsonEditor'),
            key: 'JsonEditor'
        }
    ];
}
