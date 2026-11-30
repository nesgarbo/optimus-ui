import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-page-links-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import the diagram module, listen to <i>navigatePage</i> on the root, and store page references on the saved records of the nodes.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The handler of the application, <i>followPage</i> here, chooses a valid destination page and optionally reveals its target. The root never changes the navigation of the host by itself. This skeleton assumes an initialized
                <i>store</i> with a page called <i>page</i>; the first diagram of the architecture page shows how to create the model, load the styles and dispose of the store.
            </p>
            <p>A node can refer to another page and, optionally, to a node on that page. This is a navigation relationship: a connector always stays on its own page and cannot span two independent page coordinate systems.</p>
        </app-docsectiontext>
    `
})
export class PageLinksUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" (navigatePage)="followPage($event)">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
