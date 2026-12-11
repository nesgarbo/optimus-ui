import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-setup-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import <i>GanttModule</i> in the standalone component or NgModule that owns the plan.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The module exports the task workspace, toolbar, editor, diagnostics, resource views, and their template directives. See the <a [routerLink]="'/gantt/reference/api'" fragment="entries" class="doc-link">API entry points</a>.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupImportDoc {
    readonly code1: Code = { typescript: `import { GanttModule } from '@openng/optimus-ui/gantt';` };
    readonly code2: Code = {
        typescript: `@Component({
    standalone: true,
    imports: [GanttModule]
})
export class PlanPage {}`
    };
}
