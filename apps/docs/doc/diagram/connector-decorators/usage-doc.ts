import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-decorators-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This action targets an existing connector named <i>link</i>. Inspect the returned result before reporting an applied edit.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>Decorators draw at a connector's start or end. A dash pattern belongs to the path; a midpoint adornment is a small inert graphic along it. These saved graphics carry no business or notation meaning by themselves.</p>
        </app-docsectiontext>
    `
})
export class ConnectorDecoratorsUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" (click)="root.session().connections.execute({ kind: 'decorate', id: 'link', end: 'target', decorator: { kind: 'open-arrow', size: 16 } })">Set target arrow</button>
    <!-- Diagram parts -->
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
