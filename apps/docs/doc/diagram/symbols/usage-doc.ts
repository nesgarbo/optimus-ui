import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-symbols-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Create a registry with <i>createDiagramSymbolRegistry()</i>, register each definition used by reference, and pass that registry to the root. Dispose the registry with the model owner. Embedded symbol definitions have their own
                portable record contract.
            </p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>A symbol is a reusable drawing made from inert graphics. Register a definition for rendering, then create nodes that reference its ID. Nodes retain their own position, size, rotation, ports and labels.</p>
        </app-docsectiontext>
    `
})
export class SymbolsUsageDoc {
    code1 = {
        typescript: `import { DiagramModule, createDiagramSymbolRegistry, createDiagramSymbolNode } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [symbols]="registry">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
