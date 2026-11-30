import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ssr-and-lifecycle-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind a valid <i>[value]</i> or <i>[store]</i> and a <i>pageId</i> before the root initializes. The root owns a managed store for <i>[value]</i> and borrows a supplied <i>[store]</i>. It owns its session in both cases. Optional
                transport and worker operations need explicit lifetimes, even though importing them is server-safe.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The empty graph is valid and the viewport has a measurable client height. Use <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a> to add visible content. Avoid creating random identities
                or reading browser dimensions during server rendering when the server and the client output must agree.
            </p>
        </app-docsectiontext>
    `
})
export class SsrAndLifecycleUsageDoc {
    code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DiagramRoot, DiagramViewport } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

@Component({
    selector: 'app-diagram-shell',
    standalone: true,
    imports: [DiagramRoot, DiagramViewport],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: \`<p-diagram-root [value]="model" pageId="page">
        <p-diagram-viewport label="Review diagram" style="height: 24rem" />
    </p-diagram-root>\`
})
export class DiagramShell {
    readonly model: DiagramModel = {
        schemaVersion: 1,
        id: 'document',
        pages: [{ id: 'page', name: 'Page' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
        nodes: [],
        connectors: []
    };
}`
    };
}
