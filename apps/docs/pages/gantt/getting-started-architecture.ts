import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttGettingStartedArchitectureUsageDoc } from '@/doc/gantt/sections/getting-started-architecture/usage-doc';
import { GanttGettingStartedArchitectureRuntimeModelDoc } from '@/doc/gantt/sections/getting-started-architecture/runtime-model-doc';
import { GanttGettingStartedArchitectureFirstGanttPlanDoc } from '@/doc/gantt/sections/getting-started-architecture/first-gantt-plan-doc';
import { GanttGettingStartedArchitectureDefiningAPlanDoc } from '@/doc/gantt/sections/getting-started-architecture/defining-a-plan-doc';
import { GanttGettingStartedArchitectureDataModelDoc } from '@/doc/gantt/sections/getting-started-architecture/data-model-doc';
import { GanttGettingStartedArchitectureStateOwnershipDoc } from '@/doc/gantt/sections/getting-started-architecture/state-ownership-doc';
import { GanttGettingStartedArchitectureCompoundAnatomyDoc } from '@/doc/gantt/sections/getting-started-architecture/compound-anatomy-doc';
import { GanttGettingStartedArchitectureViewStateAndRenderingDoc } from '@/doc/gantt/sections/getting-started-architecture/view-state-and-rendering-doc';
import { GanttGettingStartedArchitectureInitializeAndCleanUpDoc } from '@/doc/gantt/sections/getting-started-architecture/initialize-and-clean-up-doc';
import { GanttGettingStartedArchitectureFeatureSurfaceDoc } from '@/doc/gantt/sections/getting-started-architecture/feature-surface-doc';
import { GanttGettingStartedArchitectureRelatedDocsDoc } from '@/doc/gantt/sections/getting-started-architecture/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Gantt - Architecture - Optimus UI" header="Gantt - Architecture" description="Build a first plan and see how the Gantt model, Store, and Angular parts work together." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttGettingStartedArchitectureDemo {
    docs = [
        { id: 'usage', label: 'Usage', component: GanttGettingStartedArchitectureUsageDoc },
        { id: 'runtime-model', label: 'Runtime Model', component: GanttGettingStartedArchitectureRuntimeModelDoc },
        { id: 'first-gantt-plan', label: 'First Gantt Plan', component: GanttGettingStartedArchitectureFirstGanttPlanDoc },
        { id: 'defining-a-plan', label: 'Defining a plan', component: GanttGettingStartedArchitectureDefiningAPlanDoc },
        { id: 'data-model', label: 'Data Model', component: GanttGettingStartedArchitectureDataModelDoc },
        { id: 'state-ownership', label: 'State Ownership', component: GanttGettingStartedArchitectureStateOwnershipDoc },
        { id: 'compound-anatomy', label: 'Compound Anatomy', component: GanttGettingStartedArchitectureCompoundAnatomyDoc },
        { id: 'lifecycle-and-view-state', label: 'View State and Rendering', component: GanttGettingStartedArchitectureViewStateAndRenderingDoc },
        { id: 'initialize-and-clean-up', label: 'Initialize and Clean Up', component: GanttGettingStartedArchitectureInitializeAndCleanUpDoc },
        { id: 'feature-surface', label: 'Feature Surface', component: GanttGettingStartedArchitectureFeatureSurfaceDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttGettingStartedArchitectureRelatedDocsDoc }
    ];
}
