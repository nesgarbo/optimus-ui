import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-activities-activity-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The table lists the saved fields of activities, their defaults and their limits.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Surface</th>
                            <th>Values, defaults and limits</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>task</i>, <i>call</i>, <i>subprocess</i></td>
                            <td>The type union above; <i>subprocess: 'ordinary' | 'event' | 'transaction' | 'adHoc'</i>, and a required Boolean <i>collapsed</i>.</td>
                        </tr>
                        <tr>
                            <td><i>loop</i></td>
                            <td>Omitted means no loop. One <i>standard</i> or <i>multiInstance</i> object on tasks, calls and ordinary, transaction or ad-hoc subprocesses; excluded on event subprocesses.</td>
                        </tr>
                        <tr>
                            <td>Standard loop</td>
                            <td><i>testBefore</i> defaults to <i>false</i>; optional <i>condition</i>, nonblank and at most 2048 characters; <i>maximum</i> an integer from 1 to 1,000,000.</td>
                        </tr>
                        <tr>
                            <td>Multi-instance</td>
                            <td>
                                <i>sequential</i> defaults to <i>false</i> (parallel); optional <i>cardinality</i> and <i>completionCondition</i>, each nonblank and at most 2048 characters. A missing cardinality warns. There is no collection or
                                data-item reference profile.
                            </td>
                        </tr>
                        <tr>
                            <td><i>adHoc</i></td>
                            <td>
                                Only on ad-hoc subprocesses. <i>ordering</i> defaults to <i>parallel</i>; <i>completionCondition</i> is optional and at most 2048 characters, and a missing one warns; <i>cancelRemainingInstances</i> defaults to
                                <i>true</i> for parallel ordering and is excluded for sequential ordering. Start and End children are rejected, and an ad-hoc scope without activities warns.
                            </td>
                        </tr>
                        <tr>
                            <td><i>isForCompensation</i></td>
                            <td>Optional Boolean on task, call, and ordinary, transaction or ad-hoc subprocess. See the compensation handlers on the Events page. Compensation activities have no ordinary sequence or default flow.</td>
                        </tr>
                        <tr>
                            <td><i>defaultFlowId</i></td>
                            <td>Optional ID of an actual outgoing sequence on a compatible activity or gateway; that flow has no condition.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The inspector actions map to these same saved fields: <i>taskChange</i>, <i>subprocessChange</i>, <i>collapse</i>, <i>loopMode</i>, <i>standardLoop</i>, <i>multiLoop</i>, <i>setLoop</i>, <i>callTarget</i>, <i>scriptProperties</i>,
                <i>ruleImplementation</i>, <i>adHocOrdering</i>, <i>adHocCompletion</i>, <i>adHocCancel</i> and <i>compensationActivity</i>. <i>loopMode</i> chooses none, standard, sequential or parallel and initializes the mode-specific fields.
                Empty optional text clears the field. <i>updateNode</i> submits the complete union value through the editor. The current content permission covers same-size edits, while a required shape resize still needs resize permission. Undo and
                Redo recheck the current policy.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnActivitiesActivityReferenceDoc {}
