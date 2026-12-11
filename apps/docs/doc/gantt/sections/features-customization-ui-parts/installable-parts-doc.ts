import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-ui-parts-installable-parts-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Both presets export these components individually and through <i>GanttUIModule</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Selector</th>
                            <th>Usage</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>GanttToolbarUI</i></td>
                            <td><i>gantt-toolbar-ui</i></td>
                            <td>Place in the toolbar for plan views, editing, history, and task commands.</td>
                        </tr>
                        <tr>
                            <td><i>GanttTaskEditorUI</i></td>
                            <td><i>gantt-task-editor-ui</i></td>
                            <td>Place in an Editor definition to edit the current task and access its dependencies and calendar.</td>
                        </tr>
                        <tr>
                            <td><i>GanttDependencyEditorUI</i></td>
                            <td><i>gantt-dependency-editor-ui</i></td>
                            <td>Place in the Editor if you provide your own layout for the active task's dependencies.</td>
                        </tr>
                        <tr>
                            <td><i>GanttCalendarEditorUI</i></td>
                            <td><i>gantt-calendar-editor-ui</i></td>
                            <td>Place inside the root for calendar rules. Supply <i>calendarId</i> to target a calendar explicitly.</td>
                        </tr>
                        <tr>
                            <td><i>GanttResourceEditorUI</i></td>
                            <td><i>gantt-resource-editor-ui</i></td>
                            <td>Place inside the root for resource details, capacity, and assignments. Supply a <i>resource</i> reference when opening a specific resource.</td>
                        </tr>
                        <tr>
                            <td><i>GanttConflictUI</i></td>
                            <td><i>gantt-conflict-ui</i></td>
                            <td>Place inside the root to show operation diagnostics and help users locate affected records.</td>
                        </tr>
                        <tr>
                            <td><i>GanttOutputUI</i></td>
                            <td><i>gantt-output-ui</i></td>
                            <td>Place inside the root with export <i>options</i> for preflight and visual output.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The Grid and Timeline ship in the runtime. Use <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and Contexts</a> to customize cells, headers, bars, tooltips, and other runtime content.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsInstallablePartsDoc {}
