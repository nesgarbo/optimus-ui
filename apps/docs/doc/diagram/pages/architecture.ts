import { ArchitectureCompoundAnatomyDoc } from '@/doc/diagram/architecture/compound-anatomy-doc';
import { ArchitectureCoordinatesAndRenderingDoc } from '@/doc/diagram/architecture/coordinates-and-rendering-doc';
import { ArchitectureDataModelDoc } from '@/doc/diagram/architecture/data-model-doc';
import { ArchitectureFeatureSurfaceDoc } from '@/doc/diagram/architecture/feature-surface-doc';
import { ArchitectureFirstDiagramDoc } from '@/doc/diagram/architecture/first-diagram-doc';
import { ArchitectureInitializeAndCleanUpDoc } from '@/doc/diagram/architecture/initialize-and-clean-up-doc';
import { ArchitectureReadOnlyDoc } from '@/doc/diagram/architecture/read-only-doc';
import { ArchitectureReloadDoc } from '@/doc/diagram/architecture/reload-doc';
import { ArchitectureRuntimeModelDoc } from '@/doc/diagram/architecture/runtime-model-doc';
import { ArchitectureStateOwnershipDoc } from '@/doc/diagram/architecture/state-ownership-doc';
import { ArchitectureStoreAccessDoc } from '@/doc/diagram/architecture/store-access-doc';
import { ArchitectureUsageDoc } from '@/doc/diagram/architecture/usage-doc';

/**
 * Page "Architecture" of the Diagram docs (getting-started). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/architecture/`.
 */
export const ARCHITECTURE_PAGE = {
    id: 'architecture',
    label: 'Architecture',
    group: 'getting-started',
    description: 'Build your first canvas and learn how the model, interaction state and Angular parts work together.',
    children: [
        { id: 'architecture-usage', label: 'Usage', component: ArchitectureUsageDoc },
        { id: 'architecture-runtime-model', label: 'Runtime Model', component: ArchitectureRuntimeModelDoc },
        { id: 'architecture-first-diagram', label: 'First Diagram', component: ArchitectureFirstDiagramDoc },
        { id: 'architecture-store-access', label: 'Read or share the store', component: ArchitectureStoreAccessDoc },
        { id: 'architecture-reload', label: 'Reload a root-owned model', component: ArchitectureReloadDoc },
        { id: 'architecture-data-model', label: 'Data Model', component: ArchitectureDataModelDoc },
        { id: 'architecture-state-ownership', label: 'State Ownership', component: ArchitectureStateOwnershipDoc },
        { id: 'architecture-read-only', label: 'Read-Only Diagram', component: ArchitectureReadOnlyDoc },
        { id: 'architecture-compound-anatomy', label: 'Compound Anatomy', component: ArchitectureCompoundAnatomyDoc },
        { id: 'architecture-coordinates-and-rendering', label: 'Coordinates and Rendering', component: ArchitectureCoordinatesAndRenderingDoc },
        { id: 'architecture-initialize-and-clean-up', label: 'Initialize and Clean Up', component: ArchitectureInitializeAndCleanUpDoc },
        { id: 'architecture-feature-surface', label: 'Feature Surface', component: ArchitectureFeatureSurfaceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
