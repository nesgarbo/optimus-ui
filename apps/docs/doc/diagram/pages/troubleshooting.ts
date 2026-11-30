import { TroubleshootingAsyncAndOutputDoc } from '@/doc/diagram/troubleshooting/async-and-output-doc';
import { TroubleshootingModelAndMutationDoc } from '@/doc/diagram/troubleshooting/model-and-mutation-doc';
import { TroubleshootingPolicyGeometryInputDoc } from '@/doc/diagram/troubleshooting/policy-geometry-input-doc';
import { TroubleshootingRenderAndCompositionDoc } from '@/doc/diagram/troubleshooting/render-and-composition-doc';

/**
 * Page "Troubleshooting" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/troubleshooting/`.
 */
export const TROUBLESHOOTING_PAGE = {
    id: 'troubleshooting',
    label: 'Troubleshooting',
    group: 'reference',
    description: 'Diagnose setup, ownership, policy, geometry and transport failures.',
    children: [
        { id: 'troubleshooting-render-and-composition', label: 'Render and composition', component: TroubleshootingRenderAndCompositionDoc },
        { id: 'troubleshooting-model-and-mutation', label: 'Model and mutation', component: TroubleshootingModelAndMutationDoc },
        { id: 'troubleshooting-policy-geometry-input', label: 'Policy, geometry and input', component: TroubleshootingPolicyGeometryInputDoc },
        { id: 'troubleshooting-async-and-output', label: 'Async operations and output', component: TroubleshootingAsyncAndOutputDoc }
    ] as { id: string; label: string; component: unknown }[]
};
