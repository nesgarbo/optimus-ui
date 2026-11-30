import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-binding-owned-fields-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Every <i>refresh(&#123; nodes, edges? &#125;)</i> is a <b>complete, authoritative snapshot</b> of its namespace, and so is every result of a loader or a writer. A record that the source no longer lists is removed, so send the
                unchanged rows too: an array with only the changed rows would delete the rest.
            </p>
        </app-docsectiontext>
        <div class="doc-tablewrapper">
            <table class="doc-table">
                <thead>
                    <tr>
                        <th>Value</th>
                        <th>Ownership on refresh</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><i>data[namespace]</i></td>
                        <td>Replaced by the mapped source data. The other top-level keys of <i>data</i> survive.</td>
                    </tr>
                    <tr>
                        <td><i>extensions.primeuiData</i></td>
                        <td>The binding identity. Keep it, and use one controller per namespace per store.</td>
                    </tr>
                    <tr>
                        <td>Node parent and relational endpoints</td>
                        <td>Always owned by the source.</td>
                    </tr>
                    <tr>
                        <td><i>nodeFields</i></td>
                        <td>Complete opted-in fields: <i>type</i>, <i>bounds</i>, <i>rotation</i>, <i>ports</i>, <i>labels</i>, <i>container</i>. Default <i>[]</i>.</td>
                    </tr>
                    <tr>
                        <td><i>edgeFields</i></td>
                        <td>Complete opted-in fields: <i>type</i>, <i>waypoints</i>, <i>controls</i>, <i>labels</i>, <i>sourceDecorator</i>, <i>targetDecorator</i>. Default <i>[]</i>.</td>
                    </tr>
                    <tr>
                        <td>Other fields</td>
                        <td>Set when the record is created, then they keep the local edits. Other extensions survive.</td>
                    </tr>
                </tbody>
            </table>
        </div>
        <app-docsectiontext>
            <p>
                An opted-in field is replaced as a whole, and an optional field the template leaves out is removed. With <i>nodeFields: ['bounds']</i> each refresh restores the source geometry; without it users keep the geometry they authored. In the
                demos the mapped data lives at <i>node.data['accounts']</i>, not at <i>node.data['name']</i>.
            </p>
            <p>
                A refresh validates all its changes together. Removing a node that an unrelated child or connector still uses rejects the whole transaction, and moving a bound record out of its mapped page or layer is an ownership conflict. An equal
                snapshot returns <i>noop</i> and the unchanged records keep their references. One committed refresh is one undo unit, and the selection, the focus and the view of the surviving records stay in the same session. Undo changes the local
                model and never calls a writer; a later refresh can restore the authoritative source values.
            </p>
        </app-docsectiontext>
    `
})
export class DataBindingOwnedFieldsDoc {}
