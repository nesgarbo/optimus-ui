import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-groups-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import the diagram module and run a structural command on the session of a mounted root. The saved <i>parentId</i> defines the structural ownership; visual frames alone never own their apparent children.</p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Here <i>request</i> and the container <i>team</i> must already exist. Run <i>root.session().structure.execute(transfer)</i> from a mounted handler. This skeleton assumes an initialized <i>store</i> with a page called <i>page</i>; the
                first diagram of the architecture page shows how to create the model, load the styles and dispose of the store.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Use a container when records should move as an owned subgraph. Use a visual frame when you only want a border around an area. Spatial overlap alone creates no parent relationship. Selection and Arrange cover the ordinary selection and
                alignment.
            </p>
        </app-docsectiontext>
    `
})
export class GroupsUsageDoc {
    readonly codes = [
        {
            typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramStructureCommand } from '@openng/optimus-ui/types/diagram';

const transfer: DiagramStructureCommand = {
    kind: 'reparent',
    ids: ['request'],
    parentId: 'team'
};`,
            html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Diagram parts -->
</p-diagram-root>`
        }
    ];
}
