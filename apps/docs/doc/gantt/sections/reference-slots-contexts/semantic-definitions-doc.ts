import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-slots-contexts-semantic-definitions-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Structural definitions expose <i>$implicit</i>, <i>context</i>, and the named fields of their readonly payload. Use the implicit form for inline templates.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Definition</th>
                            <th>Match</th>
                            <th>Payload</th>
                            <th>Token</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pGanttToolbarDef</i></td>
                            <td>Toolbar</td>
                            <td><i>GanttRootPayload</i></td>
                            <td><i>GANTT_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttCellDef</i></td>
                            <td>Column ID</td>
                            <td><i>GanttCellPayload</i></td>
                            <td><i>GANTT_CELL_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttHeaderDef</i></td>
                            <td><i>grid</i> or <i>timeline</i></td>
                            <td><i>GanttHeaderPayload</i></td>
                            <td><i>GANTT_HEADER_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttTaskbarDef</i></td>
                            <td>Task kind</td>
                            <td><i>GanttTaskbarTemplateContext</i></td>
                            <td><i>GANTT_TASKBAR_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttTooltipDef</i></td>
                            <td>Task kind</td>
                            <td><i>GanttTooltipPayload</i></td>
                            <td><i>GANTT_TOOLTIP_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttEditorDef</i></td>
                            <td>Editor field</td>
                            <td><i>GanttEditorPayload</i></td>
                            <td><i>GANTT_EDITOR_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttDiagnosticsDef</i></td>
                            <td>Diagnostics</td>
                            <td><i>GanttDiagnosticsPayload</i></td>
                            <td><i>GANTT_DIAGNOSTICS_CONTEXT</i></td>
                        </tr>
                        <tr>
                            <td><i>pGanttResourceDef</i></td>
                            <td>Resource kind</td>
                            <td><i>GanttResourcePayload</i></td>
                            <td><i>GANTT_RESOURCE_CONTEXT</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The taskbar template context type, <i>GanttTaskbarTemplateContext</i>, adds <i>readOnly</i>, <i>progress</i>, and <i>layout</i> to the fields of <i>GanttTaskbarPayload</i>.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceSlotsContextsSemanticDefinitionsDoc {}
