import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesDataExportPortableContentBindRepresentationIdsDoc } from '@/doc/gantt/sections/features-data-export-portable-content/bind-representation-ids-doc';
import { GanttFeaturesDataExportPortableContentReviewWhatLeavesTheApplicationDoc } from '@/doc/gantt/sections/features-data-export-portable-content/review-what-leaves-the-application-doc';
import { GanttFeaturesDataExportPortableContentBindALiveTemplateToAProviderDoc } from '@/doc/gantt/sections/features-data-export-portable-content/bind-a-live-template-to-a-provider-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Include custom content in reports - Optimus UI"
        header="Include custom content in reports"
        description="Bind detached, portable representations to a report without mounting interactive templates."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesDataExportPortableContentDemo {
    docs = [
        { id: 'bind-representation-ids', label: 'Bind representation IDs', component: GanttFeaturesDataExportPortableContentBindRepresentationIdsDoc },
        { id: 'review-what-leaves-the-application', label: 'Review what leaves the application', component: GanttFeaturesDataExportPortableContentReviewWhatLeavesTheApplicationDoc },
        { id: 'bind-a-live-template-to-a-provider', label: 'Bind a live template to a provider', component: GanttFeaturesDataExportPortableContentBindALiveTemplateToAProviderDoc }
    ];
}
