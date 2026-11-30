import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-binding-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>
                Use data binding when business records own the content of the diagram. A <i>DiagramDataController</i> maps those records into an existing store as nodes and connectors. Keep the store, the root and the controller alive while the data
                changes: a refresh updates the records in place and never creates another editing session.
            </p>
            <p>
                Start from a valid model that already holds the target page and layer, then create the controller with a <i>DiagramDataMapping</i>. The controller and the engine behind it come from <i>&#64;openng/optimus-ui/diagram</i>; the types
                (<i>DiagramDataMapping</i>, <i>DiagramDataState</i>, <i>DiagramDataMutation</i> and the others) come from <i>&#64;openng/optimus-ui/types/diagram</i>. Stable business IDs keep a record's identity across refreshes. The application owns
                provider cancellation and the disposal of the controller.
            </p>
            <p>The complete demos below include the model, the root, the content template, the controls and the cleanup. Model creation and store disposal are covered in the setup and architecture guides.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
        <app-code [code]="template" [hideToggleCode]="true"></app-code>
    `
})
export class DataBindingUsageDoc {
    code = {
        typescript: `import { createDiagramStore, DiagramDataController, DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramDataMapping } from '@openng/optimus-ui/types/diagram';

type Account = { id: string | number; name: string; x: number; y: number };

const mapping: DiagramDataMapping<Account> = {
    namespace: 'accounts',
    pageId: 'page',
    layerId: 'layer',
    id: (row) => row.id,
    node: (row) => ({
        type: 'card',
        bounds: { x: row.x, y: row.y, width: 180, height: 90 },
        rotation: 0,
        ports: [],
        labels: [],
        data: { name: row.name }
    })
};

const binding = new DiagramDataController(store, mapping);

binding.refresh({ nodes: accounts });`
    };

    template = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
