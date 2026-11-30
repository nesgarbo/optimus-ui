import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>; see <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a>. The editor parts of this page ship in the library as
                <i>p-diagram-*-ui</i> components and are built from Optimus UI components (Button, Select, InputText, Dialog and so on), so they follow your theme. In the original product these were copied source files; here you import them and, to
                change one, replace it with your own control in its region. They use the store and the session of the mounted root, and the tables below give the ancestor each part needs, its selector and its bindings, read from the source of the
                library.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Application controls -->
    <p-diagram-viewport label="Workflow editor" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
