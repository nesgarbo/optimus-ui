import { ModelMetadataAndNotationDoc } from '@/doc/diagram/model/metadata-and-notation-doc';
import { ModelOwnershipAndCoordinatesDoc } from '@/doc/diagram/model/ownership-and-coordinates-doc';
import { ModelUsageDoc } from '@/doc/diagram/model/usage-doc';
import { ModelValidateAndChangeDoc } from '@/doc/diagram/model/validate-and-change-doc';

/**
 * Page "Model" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/model/`.
 */
export const MODEL_PAGE = {
    id: 'model',
    label: 'Model',
    group: 'reference',
    description: 'Portable records, coordinate spaces, immutable state and validation.',
    children: [
        { id: 'model-usage', label: 'Usage', component: ModelUsageDoc },
        { id: 'model-ownership-and-coordinates', label: 'Ownership and coordinates', component: ModelOwnershipAndCoordinatesDoc },
        { id: 'model-metadata-and-notation', label: 'Portable metadata and notation', component: ModelMetadataAndNotationDoc },
        { id: 'model-validate-and-change', label: 'Validate and change state', component: ModelValidateAndChangeDoc }
    ] as { id: string; label: string; component: unknown }[]
};
