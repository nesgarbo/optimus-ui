import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceResponsiveBehaviorImportDoc } from '@/doc/gantt/sections/reference-responsive-behavior/import-doc';
import { GanttReferenceResponsiveBehaviorLayoutRulesDoc } from '@/doc/gantt/sections/reference-responsive-behavior/layout-rules-doc';
import { GanttReferenceResponsiveBehaviorScrollOwnershipDoc } from '@/doc/gantt/sections/reference-responsive-behavior/scroll-ownership-doc';
import { GanttReferenceResponsiveBehaviorColumnWidthsDoc } from '@/doc/gantt/sections/reference-responsive-behavior/column-widths-doc';
import { GanttReferenceResponsiveBehaviorTimelineDoc } from '@/doc/gantt/sections/reference-responsive-behavior/timeline-doc';
import { GanttReferenceResponsiveBehaviorMobileGuidanceDoc } from '@/doc/gantt/sections/reference-responsive-behavior/mobile-guidance-doc';
import { GanttReferenceResponsiveBehaviorInspectALockedColumnDoc } from '@/doc/gantt/sections/reference-responsive-behavior/inspect-a-locked-column-doc';
import { GanttReferenceResponsiveBehaviorRelatedDocsDoc } from '@/doc/gantt/sections/reference-responsive-behavior/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Responsive behavior - Optimus UI" header="Responsive behavior" description="Look up sizing and scroll ownership for the Grid and Timeline workspace." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceResponsiveBehaviorDemo {
    docs = [
        { id: 'import', label: 'Import', component: GanttReferenceResponsiveBehaviorImportDoc },
        { id: 'height-and-scrolling', label: 'Layout Rules', component: GanttReferenceResponsiveBehaviorLayoutRulesDoc },
        { id: 'scroll-ownership', label: 'Scroll Ownership', component: GanttReferenceResponsiveBehaviorScrollOwnershipDoc },
        { id: 'width-and-locking', label: 'Column Widths', component: GanttReferenceResponsiveBehaviorColumnWidthsDoc },
        { id: 'timeline', label: 'Timeline', component: GanttReferenceResponsiveBehaviorTimelineDoc },
        { id: 'mobile-guidance', label: 'Mobile Guidance', component: GanttReferenceResponsiveBehaviorMobileGuidanceDoc },
        { id: 'inspect-a-locked-column', label: 'Inspect a locked column', component: GanttReferenceResponsiveBehaviorInspectALockedColumnDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceResponsiveBehaviorRelatedDocsDoc }
    ];
}
