import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-entries-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Entry</th>
                            <th>Runtime exports</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>&#64;openng/optimus-ui/gantt</i></td>
                            <td>
                                Task parts and definitions, <i>GanttModule</i>, contexts, resource views, document factories, Store, portable types, clipboard, CSV, MSPDI and XLSX interchange, report output, print, Worker runtime, load query, form
                                models, UI parts, and <i>defaultGanttColumns</i>.
                            </td>
                        </tr>
                        <tr>
                            <td><i>&#64;openng/optimus-ui/types/gantt</i></td>
                            <td>The generated contract types.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The UI parts export from <i>&#64;openng/optimus-ui/gantt</i> and supply <i>GanttToolbarUI</i>, <i>GanttTaskEditorUI</i>, <i>GanttDependencyEditorUI</i>, <i>GanttCalendarEditorUI</i>, <i>GanttResourceEditorUI</i>,
                <i>GanttConflictUI</i>, <i>GanttOutputUI</i>, and <i>GanttUIModule</i>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiEntriesDoc {}
