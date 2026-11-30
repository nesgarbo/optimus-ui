import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-store-access-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Read <i>root.store()</i> through an exported template reference. A descendant can inject <i>DIAGRAM_CONTEXT</i> and read its <i>store()</i> signal during initialization. A parent can use <i>viewChild.required(DiagramRoot)</i> after
                its view exists. All three return the same effective store. Read the accessor again after a reload, because the instance can change.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>If the parent needs a store before rendering, call the initial-model helper in a field initializer. It requires a synchronous injection context and owns cleanup through <i>DestroyRef</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Bind that store through <i>[store]="store"</i>. The helper reads the model once and returns the same store throughout the lifetime of its owner. Keep the common owner alive until every borrowing root detaches. It accepts the same
                optional second argument as <i>createDiagramStore(model, options)</i> (controlled mode, notation modules, custom limits). Use <i>createDiagramStore</i> directly when you need explicit validation handling.
            </p>
        </app-docsectiontext>
    `
})
export class ArchitectureStoreAccessDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [value]="model" pageId="page">
    <button type="button" (click)="save(root.store().getSnapshot())">Read model</button>
    <p-diagram-viewport label="Workflow" style="height: 24rem" />
</p-diagram-root>`
    };
    code2 = {
        typescript: `import { injectDiagramStore } from '@openng/optimus-ui/diagram';

readonly store = injectDiagramStore(initialModel);`
    };
}
