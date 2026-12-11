import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-reference-api-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>GanttModule</i> includes the runtime parts for task, resource, and assignment views and their template directives. Add it to the <i>imports</i> of a standalone component or NgModule.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiImportDoc {
    readonly code1: Code = { typescript: `import { GanttModule } from '@openng/optimus-ui/gantt';` };
}
