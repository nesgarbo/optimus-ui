import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceDataAttributesImportDoc } from '@/doc/gantt/sections/reference-data-attributes/import-doc';
import { GanttReferenceDataAttributesDataAttributesDoc } from '@/doc/gantt/sections/reference-data-attributes/data-attributes-doc';
import { GanttReferenceDataAttributesStateAttributesDoc } from '@/doc/gantt/sections/reference-data-attributes/state-attributes-doc';
import { GanttReferenceDataAttributesStylingDoc } from '@/doc/gantt/sections/reference-data-attributes/styling-doc';
import { GanttReferenceDataAttributesTestingDoc } from '@/doc/gantt/sections/reference-data-attributes/testing-doc';
import { GanttReferenceDataAttributesRelatedDocsDoc } from '@/doc/gantt/sections/reference-data-attributes/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Data attributes - Optimus UI" header="Data attributes" description="Look up DOM attributes emitted by the task Grid and Timeline." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceDataAttributesDemo {
    docs = [
        { id: 'import', label: 'Import', component: GanttReferenceDataAttributesImportDoc },
        { id: 'grid-and-timeline', label: 'Data Attributes', component: GanttReferenceDataAttributesDataAttributesDoc },
        { id: 'state-attributes', label: 'State Attributes', component: GanttReferenceDataAttributesStateAttributesDoc },
        { id: 'styling-and-testing', label: 'Styling', component: GanttReferenceDataAttributesStylingDoc },
        { id: 'testing', label: 'Testing', component: GanttReferenceDataAttributesTestingDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceDataAttributesRelatedDocsDoc }
    ];
}
