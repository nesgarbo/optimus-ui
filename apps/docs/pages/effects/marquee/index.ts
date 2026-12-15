import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { MarqueeImportDoc } from '@/doc/effects/marquee/import-doc';
import { MarqueeBasicDoc } from '@/doc/effects/marquee/basic-doc';
import { MarqueeDraggableDoc } from '@/doc/effects/marquee/draggable-doc';
import { MarqueeVerticalDoc } from '@/doc/effects/marquee/vertical-doc';
import { PTComponent } from '@/doc/effects/marquee/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Marquee Effect - Optimus UI"
        header="Marquee"
        description="Infinite scrolling strip driven by the Web Animations API."
        [docs]="docs"
        [apiDocs]="['Marquee']"
        [ptDocs]="ptComponent"
        themeDocs="marquee"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class MarqueeDemo {
    docs = [
        { id: 'import', label: 'Import', component: MarqueeImportDoc },
        { id: 'basic', label: 'Basic', component: MarqueeBasicDoc },
        { id: 'draggable', label: 'Draggable and reverse', component: MarqueeDraggableDoc },
        { id: 'vertical', label: 'Vertical', component: MarqueeVerticalDoc }
    ];

    ptComponent = PTComponent;
}
