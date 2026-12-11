import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-data-attributes-data-attributes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Attribute</th>
                            <th>Emitting element</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data-task-id</i></td>
                            <td>Grid and Timeline task row</td>
                            <td>Task ID within the displayed project.</td>
                        </tr>
                        <tr>
                            <td><i>data-column-id</i></td>
                            <td>Mounted Grid body cell</td>
                            <td>Column ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-start</i>, <i>data-finish</i></td>
                            <td>Lower-tier Timeline header cell or scheduled task bar</td>
                            <td>An interval boundary in the header or an accepted schedule date on the bar.</td>
                        </tr>
                        <tr>
                            <td><i>data-kind</i></td>
                            <td>Timeline task bar</td>
                            <td>Authored task kind.</td>
                        </tr>
                        <tr>
                            <td><i>data-segment-id</i></td>
                            <td>Timeline split stroke</td>
                            <td>Segment ID within its task.</td>
                        </tr>
                        <tr>
                            <td><i>data-edge</i></td>
                            <td>Timeline resize handle</td>
                            <td>Chronological start or finish.</td>
                        </tr>
                        <tr>
                            <td><i>data-baseline-id</i></td>
                            <td>Rendered baseline mark</td>
                            <td>Visible baseline ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-dependency-id</i></td>
                            <td>Rendered dependency path</td>
                            <td>Dependency ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-slot="gantt-task-tooltip"</i></td>
                            <td>Timeline task tooltip container</td>
                            <td>Stable styling target for the element with <i>role="tooltip"</i>, for default and custom content.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttReferenceDataAttributesDataAttributesDoc {}
