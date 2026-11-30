import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-domain-notation-install-the-module-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The optional module supplies validation and semantic copy and history rules. Pass it in <i>notationModules</i> of <i>createDiagramStore(model, options)</i>: up to 16 modules with distinct, nonempty IDs, fixed for the lifetime of the
                store. Mounting an inspector does not install one. The semantic root is a component: nest it inside <i>p-diagram-root</i>, around the viewport and the controls that edit the notation. It supplies the typed editor, the warnings and the
                status to its descendants.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Semantic root</th>
                            <th>Inspector</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>BPMN</td>
                            <td><i>p-diagram-bpmn-root</i></td>
                            <td><i>p-diagram-bpmn-inspector-ui</i></td>
                        </tr>
                        <tr>
                            <td>UML Class</td>
                            <td><i>p-diagram-uml-root</i></td>
                            <td><i>p-diagram-uml-inspector-ui</i></td>
                        </tr>
                        <tr>
                            <td>ER</td>
                            <td><i>p-diagram-er-root</i></td>
                            <td><i>p-diagram-er-inspector-ui</i></td>
                        </tr>
                        <tr>
                            <td>Activity</td>
                            <td><i>p-diagram-activity-root</i></td>
                            <td><i>p-diagram-activity-inspector-ui</i></td>
                        </tr>
                        <tr>
                            <td>Sequence</td>
                            <td><i>p-diagram-sequence-root</i></td>
                            <td><i>p-diagram-sequence-inspector-ui</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>Everything is exported from <i>@openng/optimus-ui/diagram</i>. The inspectors are editable forms for the public notation model of each profile; the model owns the typed edits, the form owns the visible controls.</p>
        </app-docsectiontext>
    `
})
export class DomainNotationInstallTheModuleDoc {
    code = {
        typescript: `import { DiagramModule, createDiagramStore, createDiagramUmlModule, createDiagramErModule } from '@openng/optimus-ui/diagram';

const created = createDiagramStore(model, { notationModules: [createDiagramUmlModule(), createDiagramErModule()] });
if (created.ok === false) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;`,
        html: `<p-diagram-root [store]="store" pageId="page">
    <p-diagram-uml-root>
        <!-- viewport and controls -->
    </p-diagram-uml-root>
</p-diagram-root>`
    };
}
