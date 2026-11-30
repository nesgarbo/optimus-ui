import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-domain-notation-choose-a-model-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use a notation when a drawing needs domain rules: a flow must stay inside its BPMN scope, a relationship must reference actual members, or a copied graph must keep its dependencies. The saved model stays the only graph; domain data
                lives in versioned <i>extensions.primeuiNotation</i> envelopes on its records.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Model</th>
                            <th>What you author</th>
                            <th>Page</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>BPMN</td>
                            <td>Processes, activities, events, gateways, participants, messages, data and visual categories</td>
                            <td>BPMN basics</td>
                        </tr>
                        <tr>
                            <td>UML Class</td>
                            <td>Classifiers, rows and typed relationships</td>
                            <td>UML Class</td>
                        </tr>
                        <tr>
                            <td>ER</td>
                            <td>Entities, fields, keys and relationships</td>
                            <td>Entity Relationship</td>
                        </tr>
                        <tr>
                            <td>Activity</td>
                            <td>Actions, pins, flows, partitions and exception handlers</td>
                            <td>Activity Basics</td>
                        </tr>
                        <tr>
                            <td>Sequence</td>
                            <td>Lifelines, occurrences, messages, activations and fragments</td>
                            <td>Sequence Basics</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                These are authoring profiles. Scripts, conditions, message names, timing and call references describe a model; Diagram does not execute a process or deliver messages. Activity has separate advanced profiles for events, ownership,
                partitions and handlers, and Sequence has separate fragment examples for operands, nesting and reuse.
            </p>
        </app-docsectiontext>
    `
})
export class DomainNotationChooseAModelDoc {}
