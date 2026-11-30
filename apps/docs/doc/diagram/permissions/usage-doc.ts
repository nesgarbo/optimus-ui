import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-permissions-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Editing policies control what the Diagram session may change. They can restrict the whole canvas, single operations on a record, or an owning container or layer. Selection and navigation stay available while ordinary editing is
                blocked. Set <i>editingOptions.readOnly</i> to block the edits of the session; the writes that the application makes to the store remain application authority.
            </p>
            <p>This skeleton assumes an initialized <i>store</i> with the page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class PermissionsUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
