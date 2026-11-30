import { SsrAndLifecycleCancellationDoc } from '@/doc/diagram/ssr-and-lifecycle/cancellation-doc';
import { SsrAndLifecycleOwnerMatrixDoc } from '@/doc/diagram/ssr-and-lifecycle/owner-matrix-doc';
import { SsrAndLifecycleReplaceModelDoc } from '@/doc/diagram/ssr-and-lifecycle/replace-model-doc';
import { SsrAndLifecycleServerRenderingDoc } from '@/doc/diagram/ssr-and-lifecycle/server-rendering-doc';
import { SsrAndLifecycleUsageDoc } from '@/doc/diagram/ssr-and-lifecycle/usage-doc';

/**
 * Page "SSR and lifecycle" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/ssr-and-lifecycle/`.
 */
export const SSR_AND_LIFECYCLE_PAGE = {
    id: 'ssr-and-lifecycle',
    label: 'SSR and lifecycle',
    group: 'reference',
    description: 'Server-safe imports, owner lifetimes, replacement and cancellation.',
    children: [
        { id: 'ssr-and-lifecycle-usage', label: 'Usage', component: SsrAndLifecycleUsageDoc },
        { id: 'ssr-and-lifecycle-server-rendering', label: 'What the server renders', component: SsrAndLifecycleServerRenderingDoc },
        { id: 'ssr-and-lifecycle-owner-matrix', label: 'Owner matrix', component: SsrAndLifecycleOwnerMatrixDoc },
        { id: 'ssr-and-lifecycle-replace-model', label: 'Replace a model or page', component: SsrAndLifecycleReplaceModelDoc },
        { id: 'ssr-and-lifecycle-cancellation', label: 'Async cancellation and recovery', component: SsrAndLifecycleCancellationDoc }
    ] as { id: string; label: string; component: unknown }[]
};
