import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-resize-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Select a resizable node before running the command. Pointer handles and numeric actions use the same editing policy.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>
                Select a node and drag a corner handle to resize it. The editor previews the size while dragging and commits one change on release. Numeric dimensions provide an alternative to dragging; both paths use the same editing policies and
                Undo.
            </p>
        </app-docsectiontext>
    `
})
export class ResizeUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" (click)="root.session().edit({ kind: 'resize', scaleX: 1.2, scaleY: 1, anchor: 'nw' })">Widen selection</button>
    <!-- Diagram parts -->
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
