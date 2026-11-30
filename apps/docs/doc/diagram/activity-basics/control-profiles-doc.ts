import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-activity-basics-control-profiles-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Control nodes follow short flow rules. Missing connections and too few branches are completeness warnings while the graph is still valid; an illegal kind, endpoint direction, scope or identity is rejected.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Node</th>
                            <th>Supported flow rule</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>initial</i></td>
                            <td>No incoming flow; only a control flow leaves it.</td>
                        </tr>
                        <tr>
                            <td><i>activityFinal</i>, <i>flowFinal</i></td>
                            <td>No outgoing flow; two different descriptive symbols.</td>
                        </tr>
                        <tr>
                            <td><i>decision</i></td>
                            <td>One primary incoming flow plus at most one explicit supplemental decision input; outgoing flows match the incoming kind and at most one has the guard else.</td>
                        </tr>
                        <tr>
                            <td><i>merge</i></td>
                            <td>At most one outgoing flow; every incoming and outgoing flow has the same kind.</td>
                        </tr>
                        <tr>
                            <td><i>fork</i></td>
                            <td>At most one incoming flow; outgoing flows have its kind.</td>
                        </tr>
                        <tr>
                            <td><i>join</i></td>
                            <td>At most one outgoing flow: an object flow when any incoming flow is one, otherwise a control flow.</td>
                        </tr>
                        <tr>
                            <td><i>action</i></td>
                            <td>Ordered owned pins; a body takes control flows and pins take object flows.</td>
                        </tr>
                        <tr>
                            <td><i>object</i></td>
                            <td>Optional descriptive <i>datatype</i> and <i>state</i>; control flows are excluded.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>Empty names of actions, objects and pins also warn. A warning never bypasses a rejection.</p>
        </app-docsectiontext>
    `
})
export class ActivityBasicsControlProfilesDoc {}
