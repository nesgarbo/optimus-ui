import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-events-editing-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Outputs</th>
                            <th>Payload</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>taskDragStart</i>, <i>taskDrag</i>, <i>taskDragStop</i></td>
                            <td><i>GanttTaskGestureEvent</i> with original and possible candidate bounds, phase, and cancellation.</td>
                        </tr>
                        <tr>
                            <td><i>taskResizeStart</i>, <i>taskResize</i>, <i>taskResizeStop</i></td>
                            <td><i>GanttTaskResizeEvent</i> with the same gesture fields and its edited edge.</td>
                        </tr>
                        <tr>
                            <td><i>linkCreate</i></td>
                            <td><i>GanttLinkCreateEvent</i> with the proposed dependency, context, and synchronous <i>preventDefault()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                For veto or approval, use synchronous link review, the Store's <i>beforeTransaction</i>, or controlled acknowledgement as appropriate. See the
                <a [routerLink]="'/gantt/reference/api'" fragment="generated-declarations" class="doc-link">generated declarations</a> for types.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceEventsEditingDoc {}
