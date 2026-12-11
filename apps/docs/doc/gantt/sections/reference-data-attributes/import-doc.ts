import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-reference-data-attributes-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: ` <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code> `
})
export class GanttReferenceDataAttributesImportDoc {
    readonly code1: Code = { typescript: `import { GanttModule } from '@openng/optimus-ui/gantt';` };
}
