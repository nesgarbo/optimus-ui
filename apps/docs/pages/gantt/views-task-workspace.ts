import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttViewsTaskWorkspaceComposeTheWorkspaceDoc } from '@/doc/gantt/sections/views-task-workspace/compose-the-workspace-doc';
import { GanttViewsTaskWorkspaceControlExpansionDoc } from '@/doc/gantt/sections/views-task-workspace/control-expansion-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Task workspace - Optimus UI" header="Task workspace" description="Read the same task rows in the Grid and Timeline." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttViewsTaskWorkspaceDemo {
    docs = [
        { id: 'compose-the-workspace', label: 'Compose the workspace', component: GanttViewsTaskWorkspaceComposeTheWorkspaceDoc },
        { id: 'control-expansion', label: 'Control expansion', component: GanttViewsTaskWorkspaceControlExpansionDoc }
    ];
}
