import { PerformanceChooseWorkloadDoc } from '@/doc/diagram/performance/choose-workload-doc';
import { PerformanceLargeGraphDoc } from '@/doc/diagram/performance/large-graph-doc';
import { PerformanceMeasuredDoc } from '@/doc/diagram/performance/measured-doc';
import { PerformanceResourceOwnershipDoc } from '@/doc/diagram/performance/resource-ownership-doc';
import { PerformanceRoutingCompletionDoc } from '@/doc/diagram/performance/routing-completion-doc';
import { PerformanceRuntimeControlsDoc } from '@/doc/diagram/performance/runtime-controls-doc';
import { PerformanceUsageDoc } from '@/doc/diagram/performance/usage-doc';

/**
 * Page "Performance" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/performance/`.
 */
export const PERFORMANCE_PAGE = {
    id: 'performance',
    label: 'Performance',
    group: 'reference',
    description: 'Choose large-model views, routing completion feedback and resource ownership for your application.',
    children: [
        { id: 'performance-usage', label: 'Usage', component: PerformanceUsageDoc },
        { id: 'performance-large-graph', label: 'Explore 10,000 nodes and 20,000 connectors', component: PerformanceLargeGraphDoc },
        { id: 'performance-runtime-controls', label: 'Runtime Controls', component: PerformanceRuntimeControlsDoc },
        { id: 'performance-measured', label: 'What was measured', component: PerformanceMeasuredDoc },
        { id: 'performance-choose-workload', label: 'Choose the workload and view', component: PerformanceChooseWorkloadDoc },
        { id: 'performance-routing-completion', label: 'Routing and layout completion', component: PerformanceRoutingCompletionDoc },
        { id: 'performance-resource-ownership', label: 'Resource ownership', component: PerformanceResourceOwnershipDoc }
    ] as { id: string; label: string; component: unknown }[]
};
