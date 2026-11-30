import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-data-and-groups-data-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The tables list the models of the data catalog and the limits that apply to each of them.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Model</th>
                            <th>Fields, defaults and limits</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Item definition</td>
                            <td><i>id</i>, optional <i>name</i>, <i>structure</i> and <i>isCollection</i>; at most 64 per page. IDs are unique across the item and definition arrays.</td>
                        </tr>
                        <tr>
                            <td>Object definition</td>
                            <td><i>id</i>, <i>kind: 'object'</i>, <i>processId</i>, <i>scopeId</i>, optional <i>name</i>, <i>itemDefinitionId</i> and <i>isCollection</i>; visible in its owning scope and its descendants.</td>
                        </tr>
                        <tr>
                            <td>Store definition</td>
                            <td>
                                <i>id</i>, <i>kind: 'store'</i>, optional <i>name</i> and <i>itemDefinitionId</i>, integer <i>capacity</i> from 0 to 1,000,000, Boolean <i>isUnlimited</i> defaulting to <i>false</i>. Unlimited overrides the capacity
                                descriptively.
                            </td>
                        </tr>
                        <tr>
                            <td>Catalog</td>
                            <td>
                                Version 1; at most 128 definitions per page; ID syntax with at most 128 characters. Optional name, state and structure are nonblank and at most 256 characters. Unknown versions, unknown fields and dangling IDs are
                                rejected.
                            </td>
                        </tr>
                        <tr>
                            <td><i>dataReference</i> node</td>
                            <td><i>dataKind: 'object' | 'store'</i>, optional <i>definitionId</i> and <i>state</i>; a missing binding is incomplete authoring. Bound names and collection markers derive from the catalog authority.</td>
                        </tr>
                        <tr>
                            <td>Process <i>dataInput</i> / <i>dataOutput</i></td>
                            <td>Optional <i>name</i>, <i>itemDefinitionId</i>, <i>isCollection</i> and <i>state</i>; top-level process or lane only, with no embedded subprocess IO nodes.</td>
                        </tr>
                        <tr>
                            <td>Owner <i>io</i></td>
                            <td>
                                <i>&#123; inputs, outputs &#125;</i>, at most 16 local IDs across both directions on tasks and calls. Send permits at most one input and no output; Receive permits at most one output and no input. Subprocess IO is
                                excluded.
                            </td>
                        </tr>
                        <tr>
                            <td>Event IO</td>
                            <td>Standalone Message, Signal, Error and Escalation events: catches and boundaries have at most one output, throws have at most one input. Composite payload mapping is excluded.</td>
                        </tr>
                        <tr>
                            <td>IO item</td>
                            <td>Local <i>id</i>, optional <i>name</i>, <i>itemDefinitionId</i>, <i>isCollection</i> and <i>state</i>; IDs are distinct across both directions.</td>
                        </tr>
                        <tr>
                            <td><i>dataAssociation</i> flow</td>
                            <td><i>direction: 'input' | 'output'</i>, the actual <i>ioId</i> and the process and scope; no assignments, no transformations and no direct reference-to-reference data transfer.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                When <i>itemDefinitionId</i> is present, its item owns the collection status, and a redundant <i>isCollection</i> on object or IO metadata is rejected. Reference labels and symbols are materialized and validated, while their geometry,
                font and label positions stay owned by the instance. <i>createDiagramBpmnNode(..., model)</i> resolves these values during the initial creation. Use <i>setDataCatalog</i>, <i>updateNode</i> and <i>setIO</i> for live atomic semantic
                and visual updates. Catalog edits check the current content permission on every BPMN node of that page.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The form operations of the inspector include <i>addItem</i>, <i>removeItem</i>, <i>toggleItemCollection</i>, <i>addDataDefinition</i>, <i>removeDataDefinition</i>, <i>definitionName</i>, <i>storeCapacity</i>, <i>saveCatalog</i>,
                <i>dataKind</i>, <i>reference</i>, <i>duplicateReference</i>, <i>processIO</i>, <i>saveIO</i>, <i>removeIO</i>, <i>clearIO</i>, <i>renameIO</i> and <i>associationIO</i>. Removing an identity that is in use is rejected; clear or repair
                the references first. <i>duplicateDataReference</i> deliberately shares an existing same-page definition, unlike generic graph duplication, which clones dependencies. <i>diagramBpmnDataCatalog</i>, <i>bpmnDataPresentation</i> and
                <i>diagramBpmnIOIdentity</i> expose the catalog, the presentation and the stable owner and local-IO identity; they do not transfer values.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnDataAndGroupsDataReferenceDoc {}
