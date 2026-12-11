import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesAccessibleLargePlanAccessibleLargePlanDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/accessible-large-plan-doc';
import { GanttExamplesAccessibleLargePlanRevealOffscreenWorkDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/reveal-offscreen-work-doc';
import { GanttExamplesAccessibleLargePlanLoadACompleteGraphDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/load-a-complete-graph-doc';
import { GanttExamplesAccessibleLargePlanBundleTheCalculationWorkerDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/bundle-the-calculation-worker-doc';
import { GanttExamplesAccessibleLargePlanCompareIndependentAxesDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/compare-independent-axes-doc';
import { GanttExamplesAccessibleLargePlanExportAnotherPlanDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/export-another-plan-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Accessible large plan - Optimus UI" header="Accessible large plan" description="Navigate and author a complete large graph through virtual rows, columns, and time cells." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesAccessibleLargePlanDemo {
    docs = [
        { id: 'overview', label: 'Accessible large plan', component: GanttExamplesAccessibleLargePlanAccessibleLargePlanDoc },
        { id: 'reveal-offscreen-work', label: 'Reveal offscreen work', component: GanttExamplesAccessibleLargePlanRevealOffscreenWorkDoc },
        { id: 'load-a-complete-graph', label: 'Load a complete graph', component: GanttExamplesAccessibleLargePlanLoadACompleteGraphDoc },
        { id: 'bundle-the-calculation-worker', label: 'Bundle the calculation Worker', component: GanttExamplesAccessibleLargePlanBundleTheCalculationWorkerDoc },
        { id: 'compare-independent-axes', label: 'Compare independent axes', component: GanttExamplesAccessibleLargePlanCompareIndependentAxesDoc },
        { id: 'export-another-plan', label: 'Export another plan', component: GanttExamplesAccessibleLargePlanExportAnotherPlanDoc }
    ];
}
