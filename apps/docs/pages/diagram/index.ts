import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DIAGRAM_PAGES } from '@/doc/diagram/pages';

@Component({
    template: `<app-doc
        docTitle="Angular Diagram Component - Optimus UI"
        header="Diagram"
        description="Diagram is a native canvas for flows, graphs and technical drawings, with nodes, ports, routed connectors, a symbol palette, layouts, notations, history and a complete editor."
        [docs]="docs"
        [apiDocs]="['Diagram']"
        themeDocs="diagram"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DiagramDemo {
    // A page with no sections yet is left out of the navigation.
    docs = DIAGRAM_PAGES.filter((page) => page.children.length > 0);
}
