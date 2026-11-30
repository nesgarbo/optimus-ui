import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-toolbar-and-actions-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Toolbar and floating actions share root command state. Use <i>DiagramQuickActionsUI</i> instead of mounting both action parts when you want its combined defaults.</p>
            <p>Use the toolbar for common tools and history. Use a command group for a short application-specific set. Floating selection actions and context menus can use those same command IDs, so availability stays consistent across surfaces.</p>
        </app-docsectiontext>
    `
})
export class ToolbarAndActionsUiCompositionDoc {
    code1 = {
        typescript: `import { DiagramToolbarUI, DiagramCommandGroupUI, DiagramSelectionActionsUI, DiagramContextActionsUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-toolbar-ui>
        <p-diagram-command-group-ui [commandIds]="['undo', 'redo', 'fit']" />
    </p-diagram-toolbar-ui>
    <p-diagram-viewport label="Review workflow" style="height: 24rem">
        <p-diagram-selection-actions-ui />
        <p-diagram-context-actions-ui />
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
