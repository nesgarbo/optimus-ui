import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksHierarchyAuthorTheOutlineDoc } from '@/doc/gantt/sections/features-tasks-hierarchy/author-the-outline-doc';
import { GanttFeaturesTasksHierarchyReadTheCurrentTreeDoc } from '@/doc/gantt/sections/features-tasks-hierarchy/read-the-current-tree-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Task hierarchy - Optimus UI" header="Task hierarchy" description="Organize tasks into summaries and distinguish the authored outline from the current view." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksHierarchyDemo {
    docs = [
        { id: 'author-the-outline', label: 'Author the outline', component: GanttFeaturesTasksHierarchyAuthorTheOutlineDoc },
        { id: 'read-the-current-tree', label: 'Read the current tree', component: GanttFeaturesTasksHierarchyReadTheCurrentTreeDoc }
    ];
}
