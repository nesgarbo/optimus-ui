import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-save-and-load-ui-composition-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>p-diagram-persistence-ui</i> presents the persistence state and calls your application's <i>loader</i> and <i>saver</i> callbacks. It supplies no storage.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SaveAndLoadUiCompositionDoc {
    code = {
        typescript: `import { DiagramPersistenceUI } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-persistence-ui [store]="store" [controller]="persistence" [loader]="loader" [saver]="saver" />
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
