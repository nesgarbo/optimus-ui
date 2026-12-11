import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GanttTaskEditorUI } from '@openng/optimus-ui/gantt';
import { SetupPlan, setupFooter, setupImports, setupWorkspace } from '@/doc/gantt/shared/gantt-setup/SetupPlan';

@Component({
    selector: 'setup-demo',
    imports: [GanttDemoEditorDialog, GanttDemoEditorSession, ...setupImports, GanttTaskEditorUI],
    standalone: true,
    template:
        setupWorkspace +
        `
        <gantt-demo-editor-dialog #taskDialog>
            <p-gantt-editor>
                <ng-container *pGanttEditorDef="let editor">
                    <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                        <gantt-task-editor-ui />
                    </ng-template>
                </ng-container>
            </p-gantt-editor>
        </gantt-demo-editor-dialog>
        ` +
        setupFooter,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SetupDemo extends SetupPlan {}
