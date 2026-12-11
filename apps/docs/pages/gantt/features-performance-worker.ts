import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesPerformanceWorkerOpenAManagedPlanDoc } from '@/doc/gantt/sections/features-performance-worker/open-a-managed-plan-doc';
import { GanttFeaturesPerformanceWorkerBundleAWorkerForAStoreYouOwnDoc } from '@/doc/gantt/sections/features-performance-worker/bundle-a-worker-for-a-store-you-own-doc';
import { GanttFeaturesPerformanceWorkerServeAnApplicationBuiltWorkerAsAStaticAssetDoc } from '@/doc/gantt/sections/features-performance-worker/serve-an-application-built-worker-as-a-static-asset-doc';
import { GanttFeaturesPerformanceWorkerCancelCalculationAndDisposeTheStoreDoc } from '@/doc/gantt/sections/features-performance-worker/cancel-calculation-and-dispose-the-store-doc';
import { GanttFeaturesPerformanceWorkerWorkerApiReferenceDoc } from '@/doc/gantt/sections/features-performance-worker/worker-api-reference-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Run calculation in a Worker - Optimus UI" header="Run calculation in a Worker" description="Calculate a managed plan in a Worker or connect a Worker to a Store you own." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesPerformanceWorkerDemo {
    docs = [
        { id: 'open-a-managed-plan', label: 'Open a managed plan', component: GanttFeaturesPerformanceWorkerOpenAManagedPlanDoc },
        { id: 'bundle-a-worker-for-a-store-you-own', label: 'Bundle a Worker for a Store you own', component: GanttFeaturesPerformanceWorkerBundleAWorkerForAStoreYouOwnDoc },
        { id: 'serve-an-application-built-worker-as-a-static-asset', label: 'Serve an application-built Worker as a static asset', component: GanttFeaturesPerformanceWorkerServeAnApplicationBuiltWorkerAsAStaticAssetDoc },
        { id: 'cancel-calculation-and-dispose-the-store', label: 'Cancel calculation and dispose the Store', component: GanttFeaturesPerformanceWorkerCancelCalculationAndDisposeTheStoreDoc },
        { id: 'worker-api-reference', label: 'Worker API reference', component: GanttFeaturesPerformanceWorkerWorkerApiReferenceDoc }
    ];
}
