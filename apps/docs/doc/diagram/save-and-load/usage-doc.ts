import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-save-and-load-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The persistence controller keeps the existing store across storage operations. Hand it your storage callbacks through <i>persistence.save(saver)</i> and <i>persistence.load(loader)</i>, and dispose it when its application owner is
                destroyed. The checkpoint examples below supply those callbacks and the error handling. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Save a native model when you need to reopen the same Diagram content. <i>DiagramPersistenceController</i> coordinates an application loader and saver with the existing store. Your application owns storage, authentication and
                durability, and the library bundles no storage service.
            </p>
            <p>All examples import from <i>@openng/optimus-ui/diagram</i> and keep the store and the root across imports and provider operations.</p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramPersistenceController } from '@openng/optimus-ui/diagram';

const persistence = new DiagramPersistenceController(store);
// Supply your storage callbacks to persistence.save(saver) and persistence.load(loader).
// Dispose persistence when its application owner is destroyed.`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Application save/load controls -->
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
