import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-events-interaction-doc',
    standalone: true,
    imports: [AppDocSectionText],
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
                            <td><i>taskClick</i>, <i>taskDblclick</i>, <i>taskMouseenter</i>, <i>taskMouseleave</i></td>
                            <td><i>GanttTaskInteractionEvent</i> with a task, its reference and optional schedule, and the native event.</td>
                        </tr>
                        <tr>
                            <td><i>linkClick</i>, <i>linkDblclick</i></td>
                            <td><i>GanttLinkInteractionEvent</i> for an existing dependency.</td>
                        </tr>
                        <tr>
                            <td><i>dateClick</i>, <i>dateDblclick</i></td>
                            <td><i>GanttDateInteractionEvent</i> with an instant and, where applicable, a task row.</td>
                        </tr>
                        <tr>
                            <td><i>resourceClick</i></td>
                            <td><i>GanttResourceInteractionEvent</i> from the optional resource view.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>dateClick</i> and <i>dateDblclick</i> are pointer-only. Click or double-click a date cell in the lower Timeline header or empty space in a Timeline task row.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceEventsInteractionDoc {}
