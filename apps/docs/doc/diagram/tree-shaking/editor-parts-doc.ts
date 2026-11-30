import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-tree-shaking-editor-parts-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The base <i>DiagramUIModule</i> references all the base editor parts. Import an individual part when the feature uses only that part. The notation inspectors, the layout settings panel and the BPMN XML parts are separate classes.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The Optimus components that a part imports (Button, Select, Dialog, ...) contribute to the bundle of the feature when the part is used. The choice of import does not remove controls that your application still renders.</p>
        </app-docsectiontext>
    `
})
export class TreeShakingEditorPartsDoc {
    code = {
        typescript: `import { DiagramNodeContentUI, DiagramOutputUI } from '@openng/optimus-ui/diagram';`
    };
}
