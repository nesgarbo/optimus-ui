import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceApiImportDoc } from '@/doc/gantt/sections/reference-api/import-doc';
import { GanttReferenceApiEntriesDoc } from '@/doc/gantt/sections/reference-api/entries-doc';
import { GanttReferenceApiFormModelsDoc } from '@/doc/gantt/sections/reference-api/form-models-doc';
import { GanttReferenceApiRootBindingsDoc } from '@/doc/gantt/sections/reference-api/root-bindings-doc';
import { GanttReferenceApiDefaultGridColumnsDoc } from '@/doc/gantt/sections/reference-api/default-grid-columns-doc';
import { GanttReferenceApiContextActionsAndHandlesDoc } from '@/doc/gantt/sections/reference-api/context-actions-and-handles-doc';
import { GanttReferenceApiNotificationsDoc } from '@/doc/gantt/sections/reference-api/notifications-doc';
import { GanttReferenceApiTemplateSelectorsDoc } from '@/doc/gantt/sections/reference-api/template-selectors-doc';
import { GanttReferenceApiWorkingCompositionDoc } from '@/doc/gantt/sections/reference-api/working-composition-doc';
import { GanttReferenceApiApiDoc } from '@/doc/gantt/sections/reference-api/api-doc';
import { GanttReferenceApiRelatedDocsDoc } from '@/doc/gantt/sections/reference-api/related-docs-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Gantt API - Optimus UI"
        header="Gantt API"
        description="Public entry points, bindings, runtime actions, and generated types for Angular Gantt."
        [docs]="docs"
        [apiDocs]="['Gantt']"
        themeDocs="gantt"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceApiDemo {
    docs = [
        { id: 'import', label: 'Import', component: GanttReferenceApiImportDoc },
        { id: 'entries', label: 'Entries', component: GanttReferenceApiEntriesDoc },
        { id: 'form-models', label: 'Form models', component: GanttReferenceApiFormModelsDoc },
        { id: 'root-bindings', label: 'Root bindings', component: GanttReferenceApiRootBindingsDoc },
        { id: 'default-grid-columns', label: 'Default grid columns', component: GanttReferenceApiDefaultGridColumnsDoc },
        { id: 'context-actions-and-handles', label: 'Context actions and handles', component: GanttReferenceApiContextActionsAndHandlesDoc },
        { id: 'notifications', label: 'Notifications', component: GanttReferenceApiNotificationsDoc },
        { id: 'template-selectors', label: 'Template selectors', component: GanttReferenceApiTemplateSelectorsDoc },
        { id: 'working-composition', label: 'Working composition', component: GanttReferenceApiWorkingCompositionDoc },
        { id: 'generated-declarations', label: 'API', component: GanttReferenceApiApiDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceApiRelatedDocsDoc }
    ];
}
