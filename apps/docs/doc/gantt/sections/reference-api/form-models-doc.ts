import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-form-models-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The main entry also exports the models behind the UI widgets. Extend one to build your own editor with the same validation and save path. See
                <a [routerLink]="'/gantt/features/customization/editor'" fragment="build-an-editor-from-a-form-model" class="doc-link">Build an editor from a form model</a>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Model</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>GanttFormModel</i></td>
                            <td>Shared base with <i>issues</i>, <i>messages</i>, <i>busy</i>, <i>pending</i>, <i>enabled</i>, <i>errorId</i>, <i>text</i>, <i>zone</i>, <i>invalid()</i>, <i>civilChoices()</i>, and <i>chooseCivil()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>GanttTaskEditorModel</i></td>
                            <td>Task draft, sections, actuals, splits, and <i>save()</i>. Needs the nearest Editor.</td>
                        </tr>
                        <tr>
                            <td><i>GanttDependencyEditorModel</i></td>
                            <td>Links of the edited task. <i>create(event)</i> passes the native event to <i>createDependency</i>.</td>
                        </tr>
                        <tr>
                            <td><i>GanttResourceEditorModel</i></td>
                            <td>Resource, capacity, and assignment drafts. Optional <i>resource</i> input.</td>
                        </tr>
                        <tr>
                            <td><i>GanttCalendarEditorModel</i></td>
                            <td>Calendar week, workweeks, and overrides. Optional <i>calendarId</i> input.</td>
                        </tr>
                        <tr>
                            <td><i>GanttToolbarModel</i></td>
                            <td>
                                Selection progress, rescheduling, baselines, outline, clipboard, and link commands. <i>run('insert-task')</i> inserts above the first selected row; <i>run('link-tasks', &#123; jsEvent &#125;)</i> needs the real event.
                                While the root is read-only, <i>readOnly()</i> is true and <i>commands()</i> lists only <i>copy-cells</i>.
                            </td>
                        </tr>
                        <tr>
                            <td><i>GanttTaskCreateModel</i></td>
                            <td>Add-task dialog state. Provide it from the dialog component.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiFormModelsDoc {}
