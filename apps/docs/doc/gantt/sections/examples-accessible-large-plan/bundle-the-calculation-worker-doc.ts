import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-accessible-large-plan-bundle-the-calculation-worker-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                When copying the <strong>Supplied Store</strong> example, include <strong>GanttSuppliedWorker.ts</strong> in the <i>gantt-demo</i> folder shown in the source tabs. Angular CLI bundles it through the relative Worker URL in
                <strong>AccessibleLargePlan.ts</strong>. See <a [routerLink]="'/gantt/features/performance/worker'" fragment="bundle-a-worker-for-a-store-you-own" class="doc-link">Bundle a Worker for a Store you own</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesAccessibleLargePlanBundleTheCalculationWorkerDoc {}
