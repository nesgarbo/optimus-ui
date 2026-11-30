import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-activities-choose-a-task-type-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the focused task editor on the Basics page to compare <i>none</i>, <i>user</i>, <i>service</i>, <i>send</i>, <i>receive</i>, <i>manual</i>, <i>script</i> and <i>businessRule</i>. The inspector supplies one Task type interaction
                for these values.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Extra modeling fields</th>
                            <th>Meaning when omitted</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>none</i>, <i>user</i>, <i>service</i>, <i>send</i>, <i>receive</i>, <i>manual</i></td>
                            <td>No subtype-specific script or rule fields</td>
                            <td>The chosen descriptive task marker</td>
                        </tr>
                        <tr>
                            <td><i>script</i></td>
                            <td><i>script</i> of at most 8192 characters; <i>scriptFormat</i> of at most 128</td>
                            <td>No script or format specified; neither executes</td>
                        </tr>
                        <tr>
                            <td><i>businessRule</i></td>
                            <td><i>implementation</i> of at most 256 characters: <i>##unspecified</i>, <i>##WebService</i> or an absolute URI-shaped identifier</td>
                            <td><i>##unspecified</i>; there is no resolver</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>Optional text is nonblank when present. Switching the subtype clears the properties that belong to the old type. The IO of an activity has separate data rules, described on the Data and groups page.</p>
        </app-docsectiontext>
    `
})
export class BpmnActivitiesChooseATaskTypeDoc {}
