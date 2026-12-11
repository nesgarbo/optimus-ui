import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-reference-events-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: ` <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code> `
})
export class GanttReferenceEventsImportDoc {
    readonly code1: Code = {
        typescript: `import type { GanttCommit } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';`
    };
}
