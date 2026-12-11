import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceTreeShakingPickAnImportStrategyDoc } from '@/doc/gantt/sections/reference-tree-shaking/pick-an-import-strategy-doc';
import { GanttReferenceTreeShakingCompleteGanttDoc } from '@/doc/gantt/sections/reference-tree-shaking/complete-gantt-doc';
import { GanttReferenceTreeShakingStandalonePartsDoc } from '@/doc/gantt/sections/reference-tree-shaking/standalone-parts-doc';
import { GanttReferenceTreeShakingOptionalEntriesDoc } from '@/doc/gantt/sections/reference-tree-shaking/optional-entries-doc';
import { GanttReferenceTreeShakingRouteLevelLoadingDoc } from '@/doc/gantt/sections/reference-tree-shaking/route-level-loading-doc';
import { GanttReferenceTreeShakingUiPartsDoc } from '@/doc/gantt/sections/reference-tree-shaking/ui-parts-doc';
import { GanttReferenceTreeShakingMeasureTheResultDoc } from '@/doc/gantt/sections/reference-tree-shaking/measure-the-result-doc';
import { GanttReferenceTreeShakingRelatedDocsDoc } from '@/doc/gantt/sections/reference-tree-shaking/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Tree shaking - Optimus UI" header="Tree shaking" description="Choose full composition imports, standalone parts, or optional feature entries." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceTreeShakingDemo {
    docs = [
        { id: 'import-the-composition-you-need', label: 'Pick an Import Strategy', component: GanttReferenceTreeShakingPickAnImportStrategyDoc },
        { id: 'complete-gantt', label: 'Complete Gantt', component: GanttReferenceTreeShakingCompleteGanttDoc },
        { id: 'standalone-parts', label: 'Standalone Parts', component: GanttReferenceTreeShakingStandalonePartsDoc },
        { id: 'load-optional-entries-where-used', label: 'Optional Entries', component: GanttReferenceTreeShakingOptionalEntriesDoc },
        { id: 'route-level-loading', label: 'Route-Level Loading', component: GanttReferenceTreeShakingRouteLevelLoadingDoc },
        { id: 'ui-parts', label: 'UI Parts', component: GanttReferenceTreeShakingUiPartsDoc },
        { id: 'check-the-production-budget', label: 'Measure the Result', component: GanttReferenceTreeShakingMeasureTheResultDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceTreeShakingRelatedDocsDoc }
    ];
}
