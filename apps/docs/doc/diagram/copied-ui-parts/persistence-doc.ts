import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-persistence-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramPersistenceHost</i> is a standalone directive that subscribes to a controller the application owns. It does not create a second controller and it does not dispose the one you supplied. Bind the same <i>store</i>,
                <i>controller</i>, <i>loader</i> and <i>saver</i> as <i>DiagramPersistenceUI</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Selector, exportAs</th>
                            <th>Required ancestor or provider</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramPersistenceUI</i></td>
                            <td><i>p-diagram-persistence-ui</i> / <i>pDiagramPersistenceUI</i></td>
                            <td>None itself; provides the persistence context</td>
                            <td>
                                <i>store</i> required <i>DiagramStore</i>; <i>controller</i> required <i>DiagramPersistenceController</i>; <i>loader</i> required <i>DiagramPersistenceLoader</i>; <i>saver</i> required <i>DiagramPersistenceSaver</i>;
                                <i>readOnly</i> <i>boolean</i>, default <i>false</i>; <i>persistedDirty</i> <i>boolean | undefined</i>, default <i>undefined</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramPersistenceHost</i></td>
                            <td><i>[pDiagramPersistenceHost]</i> / <i>pDiagramPersistenceHost</i></td>
                            <td>None itself; provides the persistence context</td>
                            <td>
                                <i>store</i> required <i>DiagramStore</i>; <i>controller</i> required <i>DiagramPersistenceController</i>; <i>loader</i> required <i>DiagramPersistenceLoader</i>; <i>saver</i> required <i>DiagramPersistenceSaver</i>;
                                <i>readOnly</i> <i>boolean</i>, default <i>false</i>; <i>persistedDirty</i> <i>boolean | undefined</i>, default <i>undefined</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramPersistenceActionsUI</i></td>
                            <td><i>p-diagram-persistence-actions-ui</i> / <i>pDiagramPersistenceActionsUI</i></td>
                            <td><i>DIAGRAM_PERSISTENCE_CONTEXT</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPersistenceImportUI</i></td>
                            <td><i>p-diagram-persistence-import-ui</i> / <i>pDiagramPersistenceImportUI</i></td>
                            <td><i>DIAGRAM_PERSISTENCE_CONTEXT</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPersistenceStatusUI</i></td>
                            <td><i>p-diagram-persistence-status-ui</i> / <i>pDiagramPersistenceStatusUI</i></td>
                            <td><i>DIAGRAM_PERSISTENCE_CONTEXT</i></td>
                            <td>None.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class CopiedUiPartsPersistenceDoc {
    code = {
        html: `<section pDiagramPersistenceHost [store]="store" [controller]="persistence" [loader]="loader" [saver]="saver">
    <p-diagram-persistence-actions-ui />
    <p-diagram-persistence-import-ui />
    <p-diagram-persistence-status-ui />
</section>`
    };
}
