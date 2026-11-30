import { ThemingAuthoredColorsDoc } from '@/doc/diagram/theming/authored-colors-doc';
import { ThemingConnectorWidthDoc } from '@/doc/diagram/theming/connector-width-doc';
import { ThemingEditorSpacingDoc } from '@/doc/diagram/theming/editor-spacing-doc';
import { ThemingGeometryAndStateDoc } from '@/doc/diagram/theming/geometry-and-state-doc';
import { ThemingInheritanceDoc } from '@/doc/diagram/theming/inheritance-doc';
import { ThemingInteractionStatesDoc } from '@/doc/diagram/theming/interaction-states-doc';
import { ThemingShellDimensionsDoc } from '@/doc/diagram/theming/shell-dimensions-doc';
import { ThemingStylesDoc } from '@/doc/diagram/theming/styles-doc';
import { ThemingTokensDoc } from '@/doc/diagram/theming/tokens-doc';

/**
 * Page "Theming" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/theming/`.
 */
export const THEMING_PAGE = {
    id: 'theming',
    label: 'Theming',
    group: 'reference',
    description: 'Theme tokens, CSS variables, editor shell dimensions and portable authored appearance.',
    children: [
        { id: 'theming-styles', label: 'Styles', component: ThemingStylesDoc },
        { id: 'theming-tokens', label: 'Diagram tokens', component: ThemingTokensDoc },
        { id: 'theming-inheritance', label: 'Inheritance and aliases', component: ThemingInheritanceDoc },
        { id: 'theming-connector-width', label: 'Connector width and zoom', component: ThemingConnectorWidthDoc },
        { id: 'theming-editor-spacing', label: 'Editor part spacing and content', component: ThemingEditorSpacingDoc },
        { id: 'theming-shell-dimensions', label: 'Editor shell dimensions', component: ThemingShellDimensionsDoc },
        { id: 'theming-authored-colors', label: 'Theme-aware and authored colors', component: ThemingAuthoredColorsDoc },
        { id: 'theming-geometry-and-state', label: 'Geometry and state styling', component: ThemingGeometryAndStateDoc },
        { id: 'theming-interaction-states', label: 'Interaction states and media behavior', component: ThemingInteractionStatesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
