import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-events-and-commands-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The <i>onCommit</i> handler of the application receives an accepted <i>DiagramCommit</i>. Pending proposals and operation events have separate channels. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>; see
                <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a>.
            </p>
            <p>
                Change saved state through the store or through an editor of the session. Read snapshots to render the state, and inspect each returned result before you present an action as applied. A preview, a pending proposal or a successful file
                download is not a model commit.
            </p>
        </app-docsectiontext>
    `
})
export class EventsAndCommandsUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" (commit)="onCommit($event)">
    <button type="button" pDiagramCommand="undo">Undo</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
