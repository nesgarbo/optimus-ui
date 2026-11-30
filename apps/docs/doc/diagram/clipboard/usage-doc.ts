import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-clipboard-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Copy, cut and paste move a diagram fragment between places. Native clipboard events and the toolbar transport reach the same session controller, and the destination page, layer and parent must be valid for the paste to commit.</p>
            <p>This skeleton assumes an initialized <i>store</i> with the page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Copy and Paste transfer a subgraph. Duplicate makes a local copy. Both allocate new Diagram IDs and keep the safe business payload of every record. The clipboard transport belongs to the application or the browser, while the meaning
                of a paste belongs to the session.
            </p>
            <p>The examples keep stores and roots stable, build their controls with library components and let each root own its session and its clipboard controller.</p>
        </app-docsectiontext>
    `
})
export class ClipboardUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" pDiagramCommand="copy">Copy</button>
    <button type="button" pDiagramCommand="paste">Paste</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
