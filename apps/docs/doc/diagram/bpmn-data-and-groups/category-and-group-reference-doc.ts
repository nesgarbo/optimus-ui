import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-data-and-groups-category-and-group-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The table lists the category catalog and the Group contract.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Surface</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>categoryCatalog</i></td>
                            <td>Version 1; at most 32 categories per page, 32 values per category and 512 member IDs per value.</td>
                        </tr>
                        <tr>
                            <td>Category</td>
                            <td><i>id</i>, optional nonblank <i>name</i> of at most 256 characters, and <i>values</i>. IDs are unique across the categories and values of the page.</td>
                        </tr>
                        <tr>
                            <td>Value</td>
                            <td><i>id</i>, optional nonblank <i>value</i> of at most 256 characters, and explicit <i>memberIds</i>.</td>
                        </tr>
                        <tr>
                            <td>Group</td>
                            <td><i>kind: 'group'</i> and optional <i>categoryValueId</i>. An unbound Group warns. A bound label derives as Category: Value, with an ID fallback. Edit the catalog text instead of the reserved label.</td>
                        </tr>
                        <tr>
                            <td>Members</td>
                            <td>Same-page events and boundaries, tasks, calls, subprocesses, gateways, data references and sequence flows; they can cross pools and scopes and belong to several values.</td>
                        </tr>
                        <tr>
                            <td>Excluded members</td>
                            <td>Participants, lanes, Groups, annotations, process IO, messages and associations. Enclosure can visually surround these without assigning logical membership.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>setCategoryCatalog</i>, <i>groupMemberIds</i>, <i>categorizeEnclosed</i>, <i>duplicateGroup</i> and <i>deleteCategorized</i> are editor operations. Capture is an additive snapshot of the fully enclosed visible flow elements, plus
                the sequences whose endpoints are enclosed; it is not a continuous recategorization. Deleting a frame leaves the metadata and the members. Deleting a member requires cleanup. Remove or rebind the frames before deleting their category
                value.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Catalog changes need the current content permission on the nodes and connectors of the page, and identity or membership changes also require the structure permission. Group binding needs the structure permission. Layer and ancestor
                locks and the history permissions apply. The inspector operations are <i>addCategory</i>, <i>renameCategory</i>, <i>removeCategory</i>, <i>addCategoryValue</i>, <i>removeCategoryValue</i>, <i>saveCategoryValue</i>, <i>bindGroup</i>,
                <i>captureGroup</i>, <i>selectGroupMembers</i> and <i>duplicateGroup</i>. <i>diagramBpmnCategoryCatalog</i>, <i>diagramBpmnCategoryValue</i> and <i>bpmnGroupLabel</i> read the derived category data.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The Graph reuse page explains how the required catalogs are captured with the graph. Native JSON saves their page-local identities. XML has format-specific type and default rules, described on the XML page: the native store
                <i>isUnlimited</i> defaults to <i>false</i>, while an omitted XML attribute follows the schema default on import.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnDataAndGroupsCategoryAndGroupReferenceDoc {}
