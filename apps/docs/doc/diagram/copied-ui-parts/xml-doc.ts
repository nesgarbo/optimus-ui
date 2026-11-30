import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-xml-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramBpmnXmlImportUI</i> needs <i>importer</i>, a <i>DiagramBpmnXmlImport</i> adapter. The application supplies the store and the session of the adapter and owns any approval decision and the detached candidate viewport. The
                panel delegates the file or source input, the preview, the accept and the cancel to the adapter, and it projects optional preview content before its diagnostics. The adapter exposes the policy-aware <i>canAccept()</i>, so a prepared
                candidate does not bypass the current editing policy.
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
                            <td><i>DiagramBpmnXmlImportUI</i></td>
                            <td><i>p-diagram-bpmn-xml-import-ui</i> / <i>pDiagramBpmnXmlImportUI</i></td>
                            <td>A <i>DiagramBpmnXmlImport</i> supplied through <i>importer</i></td>
                            <td><i>importer</i> required <i>DiagramBpmnXmlImport</i>; <i>compact</i> <i>boolean</i>, default <i>false</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramBpmnXmlImport</i></td>
                            <td><i>p-diagram-bpmn-xml-import</i> / <i>diagramBpmnXmlImport</i></td>
                            <td>None: an adapter of a store and a session</td>
                            <td>
                                <i>store</i> required <i>DiagramStore</i>; <i>session</i> required <i>DiagramSession</i>; <i>options</i> <i>DiagramBpmnXmlReadOptions</i>, default <i>&#123;&#125;</i>; <i>changed</i> output
                                <i>DiagramBpmnXmlImportState</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramBpmnXmlExport</i></td>
                            <td><i>p-diagram-bpmn-xml-export</i> / <i>diagramBpmnXmlExport</i></td>
                            <td>None: exports the value you bind</td>
                            <td>
                                <i>value</i> <i>unknown</i>, default <i>undefined</i>; <i>options</i> <i>DiagramBpmnXmlOptions</i>, default <i>&#123;&#125;</i>; <i>filename</i>, default <i>'diagram.bpmn'</i>; <i>exported</i> output
                                <i>DiagramBpmnXmlResult</i>; <i>downloaded</i> output <i>&#123; filename: string; bytes: number &#125;</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsXmlDoc {}
