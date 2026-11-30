import { StylingAndThemingUsageDoc } from '@/doc/diagram/styling-and-theming/usage-doc';
import { StylingAndThemingChooseTheStylingLayerDoc } from '@/doc/diagram/styling-and-theming/choose-the-styling-layer-doc';
import { StylingAndThemingDefaultVisualLanguageDoc } from '@/doc/diagram/styling-and-theming/default-visual-language-doc';
import { StylingAndThemingStartWithALocalOverrideDoc } from '@/doc/diagram/styling-and-theming/start-with-a-local-override-doc';
import { StylingAndThemingCoordinateADesignSystemDoc } from '@/doc/diagram/styling-and-theming/coordinate-a-design-system-doc';
import { StylingAndThemingBuildAGradientStudioDoc } from '@/doc/diagram/styling-and-theming/build-a-gradient-studio-doc';
import { StylingAndThemingStyleContentAndASpecificPathDoc } from '@/doc/diagram/styling-and-theming/style-content-and-a-specific-path-doc';
import { StylingAndThemingComposeAndSizeControlsDoc } from '@/doc/diagram/styling-and-theming/compose-and-size-controls-doc';
import { StylingAndThemingKeepThemeAndAuthoredPaintSeparateDoc } from '@/doc/diagram/styling-and-theming/keep-theme-and-authored-paint-separate-doc';
import { StylingAndThemingCarryADesignIntoExportDoc } from '@/doc/diagram/styling-and-theming/carry-a-design-into-export-doc';
import { StylingAndThemingCheckInteractionAndMediaStatesDoc } from '@/doc/diagram/styling-and-theming/check-interaction-and-media-states-doc';

/**
 * Page "Styling and theming" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/styling-and-theming/`.
 */
export const STYLING_AND_THEMING_PAGE = {
    id: 'styling-and-theming',
    label: 'Styling and theming',
    group: 'customization',
    description: 'Build scoped visual systems with theme roles, custom node content and composable copied controls.',
    children: [
        { id: 'styling-and-theming-usage', label: 'Usage', component: StylingAndThemingUsageDoc },
        { id: 'styling-and-theming-choose-the-styling-layer', label: 'Choose the styling layer', component: StylingAndThemingChooseTheStylingLayerDoc },
        { id: 'styling-and-theming-default-visual-language', label: 'Default visual language', component: StylingAndThemingDefaultVisualLanguageDoc },
        { id: 'styling-and-theming-start-with-a-local-override', label: 'Start with a local override', component: StylingAndThemingStartWithALocalOverrideDoc },
        { id: 'styling-and-theming-coordinate-a-design-system', label: 'Coordinate a design system', component: StylingAndThemingCoordinateADesignSystemDoc },
        { id: 'styling-and-theming-build-a-gradient-studio', label: 'Build a gradient studio', component: StylingAndThemingBuildAGradientStudioDoc },
        { id: 'styling-and-theming-style-content-and-a-specific-path', label: 'Style content and a specific path', component: StylingAndThemingStyleContentAndASpecificPathDoc },
        { id: 'styling-and-theming-compose-and-size-controls', label: 'Compose and size controls', component: StylingAndThemingComposeAndSizeControlsDoc },
        { id: 'styling-and-theming-keep-theme-and-authored-paint-separate', label: 'Keep theme and authored paint separate', component: StylingAndThemingKeepThemeAndAuthoredPaintSeparateDoc },
        { id: 'styling-and-theming-carry-a-design-into-export', label: 'Carry a design into export', component: StylingAndThemingCarryADesignIntoExportDoc },
        { id: 'styling-and-theming-check-interaction-and-media-states', label: 'Check interaction and media states', component: StylingAndThemingCheckInteractionAndMediaStatesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
