import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-events-and-commands-transactions-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A <i>DiagramTransaction</i> requires <i>id</i>, <i>origin</i> and <i>commands</i>; <i>baseRevision</i> is optional, and when it is given it must match the current revision or the transaction is <i>stale</i>. <i>origin.kind</i> is one
                of <i>'user'</i>, <i>'api'</i>, <i>'import'</i>, <i>'remote'</i>, <i>'undo'</i> or <i>'redo'</i>, with an optional <i>actorId</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>DiagramCommand.kind</i></th>
                            <th>Required fields</th>
                            <th>Behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>'add'</i></td>
                            <td><i>collection</i>, <i>record</i></td>
                            <td>Insert a record; the optional <i>index</i> controls the insertion.</td>
                        </tr>
                        <tr>
                            <td><i>'replace'</i></td>
                            <td><i>collection</i>, <i>record</i></td>
                            <td>Replace one existing record.</td>
                        </tr>
                        <tr>
                            <td><i>'update'</i></td>
                            <td><i>collection</i>, <i>id</i>, <i>changes</i></td>
                            <td>Update fields other than the identity.</td>
                        </tr>
                        <tr>
                            <td><i>'remove'</i></td>
                            <td><i>collection</i>, <i>id</i></td>
                            <td>Remove the named record; the final graph must still validate.</td>
                        </tr>
                        <tr>
                            <td><i>'reorder'</i></td>
                            <td><i>collection</i>, <i>ids</i></td>
                            <td>Supply the authored order of the collection.</td>
                        </tr>
                        <tr>
                            <td><i>'replace-model'</i></td>
                            <td><i>model</i></td>
                            <td>Replace the whole portable model atomically.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The collections are <i>'pages'</i>, <i>'layers'</i>, <i>'nodes'</i> and <i>'connectors'</i>. The mapped command union binds the type of each <i>record</i> and <i>changes</i> to its collection, so do not cast a node record into a layer
                command. All commands of a transaction validate and commit together, and a failed transaction leaves the model unchanged.
            </p>
            <p>
                A <i>DiagramProposal</i> includes <i>id</i>, <i>origin</i>, <i>baseRevision</i>, the readonly <i>model</i> and the <i>patches</i>. The patches distinguish record, order and metadata changes. A <i>DiagramCommit</i> adds the accepted
                <i>revision</i>.
            </p>
        </app-docsectiontext>
    `
})
export class EventsAndCommandsTransactionsDoc {}
