import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttGroupingTaskProjectionChangeTheViewDoc } from '@/doc/gantt/sections/grouping-task-projection/change-the-view-doc';
import { GanttGroupingTaskProjectionFilterByAColumnValueDoc } from '@/doc/gantt/sections/grouping-task-projection/filter-by-a-column-value-doc';
import { GanttGroupingTaskProjectionPreserveAValidLayoutDoc } from '@/doc/gantt/sections/grouping-task-projection/preserve-a-valid-layout-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Group and filter task rows - Optimus UI" header="Group and filter task rows" description="Sort, search, group, and arrange columns without changing the authored plan." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttGroupingTaskProjectionDemo {
    docs = [
        { id: 'change-the-view', label: 'Change the view', component: GanttGroupingTaskProjectionChangeTheViewDoc },
        { id: 'filter-by-a-column-value', label: 'Filter by a column value', component: GanttGroupingTaskProjectionFilterByAColumnValueDoc },
        { id: 'preserve-a-valid-layout', label: 'Preserve a valid layout', component: GanttGroupingTaskProjectionPreserveAValidLayoutDoc }
    ];
}
