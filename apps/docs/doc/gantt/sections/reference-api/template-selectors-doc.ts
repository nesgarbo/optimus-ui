import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-template-selectors-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Definition</th>
                            <th>Selects</th>
                            <th>Readonly payload</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pGanttToolbarDef</i></td>
                            <td>Toolbar content</td>
                            <td><i>GanttRootPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttCellDef</i></td>
                            <td>Grid column ID</td>
                            <td><i>GanttCellPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttHeaderDef</i></td>
                            <td><i>grid</i> or <i>timeline</i></td>
                            <td><i>GanttHeaderPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttTaskbarDef</i></td>
                            <td>Task kind</td>
                            <td><i>GanttTaskbarPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttTooltipDef</i></td>
                            <td>Task kind</td>
                            <td><i>GanttTooltipPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttEditorDef</i></td>
                            <td>Editor field</td>
                            <td><i>GanttEditorPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttDiagnosticsDef</i></td>
                            <td>Diagnostic content</td>
                            <td><i>GanttDiagnosticsPayload</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttResourceDef</i></td>
                            <td>Resource kind</td>
                            <td><i>GanttResourcePayload</i> from <i>/resources</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                For cell, taskbar, tooltip, and resource definitions, an exact selector takes precedence over a fallback with no selector. The last declaration wins among definitions with the same key. The editor renders exact definitions in field
                order and uses its general fallback when no exact definitions are registered. Structural templates expose <i>$implicit</i>, <i>context</i>, and named payload fields.
            </p>
            <p>
                Taskbars expose <i>snapshot: GanttReadonly&lt;GanttSnapshot&gt;</i> from the mounted row publication and <i>rollupProgress: number | null</i>. Diagnostics exposes <i>snapshot: GanttReadonly&lt;GanttSnapshot&gt; | null</i> from its
                accepted calculation publication. See <a [routerLink]="'/gantt/reference/slots-contexts'" fragment="accepted-snapshots-and-rollup-progress" class="doc-link">Slots and contexts</a> for the Angular context types and summary calculation.
            </p>
            <p>
                See <a [routerLink]="'/gantt/getting-started/architecture'" fragment="first-gantt-plan" class="doc-link">First plan</a> for a working composition and
                <a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Controlled State</a> for a supplied Store.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiTemplateSelectorsDoc {}
