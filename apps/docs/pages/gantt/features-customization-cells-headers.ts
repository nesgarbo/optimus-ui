import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationCellsHeadersDeclareColumnsDoc } from '@/doc/gantt/sections/features-customization-cells-headers/declare-columns-doc';
import { GanttFeaturesCustomizationCellsHeadersDefineInnerContentDoc } from '@/doc/gantt/sections/features-customization-cells-headers/define-inner-content-doc';
import { GanttFeaturesCustomizationCellsHeadersAddPhasesToTheTimelineHeaderDoc } from '@/doc/gantt/sections/features-customization-cells-headers/add-phases-to-the-timeline-header-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Customize columns, cells, and headers - Optimus UI"
        header="Customize columns, cells, and headers"
        description="Add status, ownership, and date context to the Grid and Timeline."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationCellsHeadersDemo {
    docs = [
        { id: 'declare-columns', label: 'Declare columns', component: GanttFeaturesCustomizationCellsHeadersDeclareColumnsDoc },
        { id: 'define-inner-content', label: 'Define inner content', component: GanttFeaturesCustomizationCellsHeadersDefineInnerContentDoc },
        { id: 'add-phases-to-the-timeline-header', label: 'Add phases to the timeline header', component: GanttFeaturesCustomizationCellsHeadersAddPhasesToTheTimelineHeaderDoc }
    ];
}
