import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-controlled-state-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Create the store with <i>mode: 'controlled'</i> when the application must decide on every edit. Subscribe to the proposals and acknowledge the matching transaction and revision before you present an edit as saved. The model below is
                the valid <i>DiagramModel</i> your application owns.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This skeleton assumes an initialized <i>store</i> with the page <i>page</i>. The architecture page shows the model creation and the style imports, and the lifecycle page shows how the caller disposes its own store.</p>
            <p>
                Choose <i>mode: 'managed'</i> to commit valid edits at once. Choose <i>mode: 'controlled'</i> when your application must accept or reject each proposal, which is a model change that has not been committed yet. Neither mode merges
                changes from concurrent authors, and neither gives a collaborative Undo.
            </p>
        </app-docsectiontext>
    `
})
export class ControlledStateUsageDoc {
    code = {
        typescript: `import { DiagramModule, createDiagramStore } from '@openng/optimus-ui/diagram';

// model is the valid DiagramModel owned by the application.
const created = createDiagramStore(model, { mode: 'controlled' });
if (created.ok === false) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
