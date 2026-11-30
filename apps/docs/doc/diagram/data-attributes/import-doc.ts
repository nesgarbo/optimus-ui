import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-attributes-import-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The attributes below are written by the parts of <i>DiagramModule</i> and by the editor parts. They are read-only markers: use them in CSS selectors and in browser tests, and never write them from application code.</p>
        </app-docsectiontext>
    `
})
export class DataAttributesImportDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
