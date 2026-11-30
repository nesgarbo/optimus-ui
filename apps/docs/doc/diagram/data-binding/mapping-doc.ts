import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-binding-mapping-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: `
        <div class="doc-tablewrapper">
            <table class="doc-table">
                <thead>
                    <tr>
                        <th>Mapping member</th>
                        <th>Contract</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><i>namespace</i></td>
                        <td>Required string matching <i>[A-Za-z][A-Za-z0-9_-]&#123;0,39&#125;</i>. It isolates the ownership of one binding.</td>
                    </tr>
                    <tr>
                        <td><i>pageId</i>, <i>layerId</i></td>
                        <td>Required IDs of an existing page and of a layer that belongs to it.</td>
                    </tr>
                    <tr>
                        <td><i>id(row)</i></td>
                        <td>Required. Returns a nonempty string of at most 1,024 characters, or a safe integer.</td>
                    </tr>
                    <tr>
                        <td><i>node(row, context)</i></td>
                        <td>Required node template without <i>id</i>, <i>pageId</i>, <i>layerId</i> and <i>parentId</i>. The context carries the allocated <i>id</i>, the <i>businessId</i> and the <i>depth</i>.</td>
                    </tr>
                    <tr>
                        <td><i>parentId(row)</i></td>
                        <td>Optional flat parent business ID, or <i>null</i>. Choose this or <i>children</i>.</td>
                    </tr>
                    <tr>
                        <td><i>children(row)</i></td>
                        <td>Optional array of nested rows. Choose this or <i>parentId</i>.</td>
                    </tr>
                    <tr>
                        <td><i>hierarchy</i></td>
                        <td>Required with either hierarchy accessor, and omitted for flat records. <i>containment</i> writes real parents; <i>connectors</i> creates parent-to-child connectors between root-level nodes.</td>
                    </tr>
                    <tr>
                        <td><i>edges</i></td>
                        <td>
                            Required when the source has explicit edges. The callbacks <i>id</i>, <i>source</i> and <i>target</i> return business IDs; <i>connector(row, context)</i> returns the connector template without structural IDs or endpoints.
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
        <app-docsectiontext>
            <p>
                Containment needs parent templates that can hold children (a <i>container</i> is set) and bounds that are local to the parent. A hierarchy parent must exist, cycles are invalid and the depth is limited to 32 levels. The lower graph of
                the demo uses flat parent IDs for hierarchy connectors and adds an independent return relationship through <i>source.edges</i>. Cycles between relations are allowed. Duplicate identities and missing endpoints reject the whole refresh.
            </p>
            <p>
                The mapping callbacks receive detached, frozen rows. Keep them pure and return inert JSON: getters, functions, cycles, non-finite numbers and invalid geometry fail atomically. A binding holds at most 1,000 nodes, 4,000 explicit edges
                and 10,000 retained identities, deleted-record reservations included.
            </p>
        </app-docsectiontext>
    `
})
export class DataBindingMappingDoc {}
