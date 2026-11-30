import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-state-ownership-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Node bounds, connector endpoints and labels belong to the model. Selection, the active tool, zoom and pan belong to the session. Selecting a node or fitting the view does not create an Undo entry. A committed resize or connection
                does.
            </p>
            <p>
                Pointer gestures preview changes before they commit. Cancelling a gesture discards its preview, and a completed gesture becomes one atomic change. Application controls can submit edits through <i>root.session().edit(...)</i>, which
                uses the same editing policy and validation as the canvas.
            </p>
            <p>
                The examples use the default <b>managed</b> mode of the store: accepted transactions commit immediately. <a routerLink="/diagram" fragment="controlled-state-usage" class="doc-link">Controlled State</a> lets a host approve proposals
                before they commit. Use <a routerLink="/diagram" fragment="save-and-load-usage" class="doc-link">Save and Load</a> to persist the model.
            </p>
            <p>
                <i>DiagramStore</i> and <i>DiagramSession</i> are interfaces of <i>&#64;openng/optimus-ui/types/diagram</i>, so use them for type annotations. The root creates its own session. If your application needs a separate session, create it
                with the public factories and a page ID of the model. Dispose a manually created session before its store.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Neither interface exports a constructor, so queries such as <i>typeof DiagramStore</i> are not available. Use <i>typeof createDiagramStore</i> for the factory signature.</p>
        </app-docsectiontext>
    `
})
export class ArchitectureStateOwnershipDoc {
    code = {
        typescript: `import { createDiagramSession, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';

function createOwnedSession(model: DiagramModel, pageId: string) {
    const result = createDiagramStore(model);
    if (!result.ok) throw new Error('Invalid diagram model.');

    const store: DiagramStore = result.value;
    const session: DiagramSession = createDiagramSession(store, pageId);
    return { store, session };
}`
    };
}
