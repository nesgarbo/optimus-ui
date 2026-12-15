import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/highlighter/pt/PTComponent';
import { HighlighterImportDoc } from '@/doc/effects/highlighter/import-doc';
import { HighlighterBasicDoc } from '@/doc/effects/highlighter/basic-doc';
import { HighlighterShapesDoc } from '@/doc/effects/highlighter/shapes-doc';

@Component({
    template: `<app-doc docTitle="Angular Highlighter Effect - Optimus UI" header="Highlighter" description="Marker style annotations around text." [docs]="docs" [apiDocs]="['Highlighter']" [ptDocs]="ptComponent" themeDocs="highlighter"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class HighlighterDemo {
    docs = [
        { id: 'import', label: 'Import', component: HighlighterImportDoc },
        { id: 'basic', label: 'Basic', component: HighlighterBasicDoc },
        { id: 'shapes', label: 'Shapes', component: HighlighterShapesDoc }
    ];

    ptComponent = PTComponent;
}
