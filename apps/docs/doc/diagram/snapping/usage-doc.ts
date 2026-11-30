import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-snapping-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Configure snapping on the root. The viewport renders aids automatically; do not add a second aids renderer.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>
                Editor aids are local session preferences. They help pointer placement without rewriting saved graph records or replacing explicit Arrange commands. Use the ordinary root and viewport; bind root <i>aidOptions</i> from your
                application.
            </p>
        </app-docsectiontext>
    `
})
export class SnappingUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [aidOptions]="{ grid: true, rulers: true, snap: true, gridSize: 20 }">
    <!-- Diagram parts -->
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
