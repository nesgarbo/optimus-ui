import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-reference-slots-contexts-imports-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: ` <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code> `
})
export class GanttReferenceSlotsContextsImportsDoc {
    readonly code1: Code = {
        typescript: `import { GANTT_CELL_CONTEXT } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';`
    };
}
