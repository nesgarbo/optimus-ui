import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-tree-shaking-single-entry-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The layouts, the palette, the notations, the BPMN XML transport, the output controls and the editor parts are not separate entries: they are all exported from <i>&#64;openng/optimus-ui/diagram</i>. The package declares
                <i>sideEffects: false</i>, so a bundler may drop what your code never references, but there is no sub-entry to leave out.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>These two imports are independent: tree placement does not require ER, and ER does not require automatic placement. A semantic module belongs in <i>notationModules</i> of the store: importing its factory alone does not register it.</p>
        </app-docsectiontext>
    `
})
export class TreeShakingSingleEntryDoc {
    code = {
        typescript: `import { DiagramLayout, treeDiagramLayout } from '@openng/optimus-ui/diagram';
import { DiagramErRoot, createDiagramErModule } from '@openng/optimus-ui/diagram';`
    };
}
