import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceEventsImportDoc } from '@/doc/gantt/sections/reference-events/import-doc';
import { GanttReferenceEventsEventsDoc } from '@/doc/gantt/sections/reference-events/events-doc';
import { GanttReferenceEventsNavigationDoc } from '@/doc/gantt/sections/reference-events/navigation-doc';
import { GanttReferenceEventsInteractionDoc } from '@/doc/gantt/sections/reference-events/interaction-doc';
import { GanttReferenceEventsEditingDoc } from '@/doc/gantt/sections/reference-events/editing-doc';
import { GanttReferenceEventsDataChangesDoc } from '@/doc/gantt/sections/reference-events/data-changes-doc';
import { GanttReferenceEventsObserveALinkReviewDoc } from '@/doc/gantt/sections/reference-events/observe-a-link-review-doc';
import { GanttReferenceEventsRelatedDocsDoc } from '@/doc/gantt/sections/reference-events/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Events - Optimus UI" header="Events" description="Look up root outputs and distinguish notifications from accepted transactions." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceEventsDemo {
    docs = [
        { id: 'import', label: 'Import', component: GanttReferenceEventsImportDoc },
        { id: 'events', label: 'Events', component: GanttReferenceEventsEventsDoc },
        { id: 'view-and-source', label: 'Navigation', component: GanttReferenceEventsNavigationDoc },
        { id: 'interaction', label: 'Interaction', component: GanttReferenceEventsInteractionDoc },
        { id: 'editing', label: 'Editing', component: GanttReferenceEventsEditingDoc },
        { id: 'accepted-changes', label: 'Data Changes', component: GanttReferenceEventsDataChangesDoc },
        { id: 'observe-a-link-review', label: 'Observe a link review', component: GanttReferenceEventsObserveALinkReviewDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceEventsRelatedDocsDoc }
    ];
}
