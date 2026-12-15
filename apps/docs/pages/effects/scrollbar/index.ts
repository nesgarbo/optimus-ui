import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { ScrollbarImportDoc } from '@/doc/effects/scrollbar/import-doc';
import { ScrollbarBasicDoc } from '@/doc/effects/scrollbar/basic-doc';
import { ScrollbarAutohideDoc } from '@/doc/effects/scrollbar/autohide-doc';
import { ScrollbarHorizontalDoc } from '@/doc/effects/scrollbar/horizontal-doc';
import { PTComponent } from '@/doc/effects/scrollbar/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Scrollbar Effect - Optimus UI"
        header="Scrollbar"
        description="Custom overlay scrollbar on top of a native scroller."
        [docs]="docs"
        [apiDocs]="['Scrollbar']"
        [ptDocs]="ptComponent"
        themeDocs="scrollbar"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ScrollbarDemo {
    docs = [
        { id: 'import', label: 'Import', component: ScrollbarImportDoc },
        { id: 'basic', label: 'Basic', component: ScrollbarBasicDoc },
        { id: 'autohide', label: 'Auto hide', component: ScrollbarAutohideDoc },
        { id: 'horizontal', label: 'Horizontal', component: ScrollbarHorizontalDoc }
    ];

    ptComponent = PTComponent;
}
