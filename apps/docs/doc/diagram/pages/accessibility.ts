import { AccessibilityCustomContentDoc } from '@/doc/diagram/accessibility/custom-content-doc';
import { AccessibilityFocusAndSelectionDoc } from '@/doc/diagram/accessibility/focus-and-selection-doc';
import { AccessibilityNameAndOrientDoc } from '@/doc/diagram/accessibility/name-and-orient-doc';
import { AccessibilityNonDragDoc } from '@/doc/diagram/accessibility/non-drag-doc';
import { AccessibilityUsageDoc } from '@/doc/diagram/accessibility/usage-doc';
import { AccessibilityValidateDoc } from '@/doc/diagram/accessibility/validate-doc';

/**
 * Page "Accessibility" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/accessibility/`.
 */
export const ACCESSIBILITY_PAGE = {
    id: 'accessibility',
    label: 'Accessibility',
    group: 'reference',
    description: 'Names, focus, announcements and non-drag paths, with input and accessibility limits.',
    children: [
        { id: 'accessibility-usage', label: 'Usage', component: AccessibilityUsageDoc },
        { id: 'accessibility-name-and-orient', label: 'Name and orient the viewport', component: AccessibilityNameAndOrientDoc },
        { id: 'accessibility-focus-and-selection', label: 'Focus and selection', component: AccessibilityFocusAndSelectionDoc },
        { id: 'accessibility-non-drag', label: 'Non-drag authoring', component: AccessibilityNonDragDoc },
        { id: 'accessibility-custom-content', label: 'Custom overlays and content', component: AccessibilityCustomContentDoc },
        { id: 'accessibility-validate', label: 'Validate the application', component: AccessibilityValidateDoc }
    ] as { id: string; label: string; component: unknown }[]
};
