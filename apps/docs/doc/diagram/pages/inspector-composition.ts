import { InspectorCompositionUsageDoc } from '@/doc/diagram/inspector-composition/usage-doc';
import { InspectorCompositionUiCompositionDoc } from '@/doc/diagram/inspector-composition/ui-composition-doc';
import { InspectorCompositionHandleEmptySingleAndMixedSelectionsDoc } from '@/doc/diagram/inspector-composition/handle-empty-single-and-mixed-selections-doc';
import { InspectorCompositionComposeOnlyTheSectionsYouNeedDoc } from '@/doc/diagram/inspector-composition/compose-only-the-sections-you-need-doc';
import { InspectorCompositionEditOneOfSeveralSavedLabelsDoc } from '@/doc/diagram/inspector-composition/edit-one-of-several-saved-labels-doc';
import { InspectorCompositionKeepNotationFieldsInTheirSemanticContextDoc } from '@/doc/diagram/inspector-composition/keep-notation-fields-in-their-semantic-context-doc';
import { InspectorCompositionComposeANotationInspectorDoc } from '@/doc/diagram/inspector-composition/compose-a-notation-inspector-doc';

/**
 * Page "Inspector composition" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/inspector-composition/`.
 */
export const INSPECTOR_COMPOSITION_PAGE = {
    id: 'inspector-composition',
    label: 'Inspector composition',
    group: 'customization',
    description: 'Use generic selection controls, replace sections and keep semantic notation forms within their own roots.',
    children: [
        { id: 'inspector-composition-usage', label: 'Usage', component: InspectorCompositionUsageDoc },
        { id: 'inspector-composition-ui-composition', label: 'UI Composition', component: InspectorCompositionUiCompositionDoc },
        { id: 'inspector-composition-handle-empty-single-and-mixed-selections', label: 'Handle empty, single and mixed selections', component: InspectorCompositionHandleEmptySingleAndMixedSelectionsDoc },
        { id: 'inspector-composition-compose-only-the-sections-you-need', label: 'Compose only the sections you need', component: InspectorCompositionComposeOnlyTheSectionsYouNeedDoc },
        { id: 'inspector-composition-edit-one-of-several-saved-labels', label: 'Edit one of several saved labels', component: InspectorCompositionEditOneOfSeveralSavedLabelsDoc },
        { id: 'inspector-composition-keep-notation-fields-in-their-semantic-context', label: 'Keep notation fields in their semantic context', component: InspectorCompositionKeepNotationFieldsInTheirSemanticContextDoc },
        { id: 'inspector-composition-compose-a-notation-inspector', label: 'Compose a notation inspector', component: InspectorCompositionComposeANotationInspectorDoc }
    ] as { id: string; label: string; component: unknown }[]
};
