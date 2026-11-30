import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-search-and-reveal-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Query the saved records of a page with <i>queryDiagramSemanticPage</i>, independently of the node views the viewport has mounted. When the reader picks a result, use the selection, focus and reveal methods of the active session.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This skeleton assumes an initialized <i>store</i> with a page called <i>page</i>; the first diagram of the architecture page shows how to create the model, load the styles and dispose of the store.</p>
        </app-docsectiontext>
    `
})
export class SearchAndRevealUsageDoc {
    code = {
        typescript: `import { DiagramModule, queryDiagramSemanticPage } from '@openng/optimus-ui/diagram';
import type { DiagramSemanticQuery } from '@openng/optimus-ui/types/diagram';

const query: DiagramSemanticQuery = { search: 'Review', offset: 0, limit: 5 };
const results = queryDiagramSemanticPage(store.getSnapshot(), 'page', query);`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Application search and result controls -->
    <p-diagram-viewport #canvas="pDiagramViewport" label="Searchable workflow" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
