import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-accessibility-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Give the viewport a meaningful name and provide named controls that do not need dragging. Validate custom content in the real accessibility environment of the application. This skeleton assumes an initialized <i>store</i> with the
                page <i>page</i>; see <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a>.
            </p>
            <p>
                Use the keyboard paths of the graph and an accessible textual explorer next to the canvas. Custom nodes and editor parts remain part of the accessible interface of the application: give them names, keep the native input ownership and
                show the policy reason when an action is unavailable.
            </p>
        </app-docsectiontext>
    `
})
export class AccessibilityUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" pDiagramCommand="fit">Fit diagram</button>
    <p-diagram-viewport label="Review workflow" style="height: 24rem">
        <!-- Optional accessible overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
