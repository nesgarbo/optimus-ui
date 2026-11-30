import { PaletteUsageDoc } from '@/doc/diagram/palette/usage-doc';
import { PaletteInsertASymbolDoc } from '@/doc/diagram/palette/insert-a-symbol-doc';
import { PaletteSearchAndCategoriesDoc } from '@/doc/diagram/palette/search-and-categories-doc';
import { PaletteCustomizeItemsOrTheWholeUiDoc } from '@/doc/diagram/palette/customize-items-or-the-whole-ui-doc';
import { PaletteCaptureAGraphAndSaveThePaletteDoc } from '@/doc/diagram/palette/capture-a-graph-and-save-the-palette-doc';
import { PaletteCancellationAndLifetimeDoc } from '@/doc/diagram/palette/cancellation-and-lifetime-doc';

/**
 * Page "Palette" of the Diagram docs (nodes). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/palette/`.
 */
export const PALETTE_PAGE = {
    id: 'palette',
    label: 'Palette',
    group: 'nodes',
    description: 'Insert reusable symbols, search a catalog, customize palette UI, and save selected graphs as portable palette JSON.',
    children: [
        { id: 'palette-usage', label: 'Usage', component: PaletteUsageDoc },
        { id: 'palette-insert-a-symbol', label: 'Insert a symbol', component: PaletteInsertASymbolDoc },
        { id: 'palette-search-and-categories', label: 'Search and categories', component: PaletteSearchAndCategoriesDoc },
        { id: 'palette-customize-items-or-the-whole-ui', label: 'Customize items or the whole UI', component: PaletteCustomizeItemsOrTheWholeUiDoc },
        { id: 'palette-capture-a-graph-and-save-the-palette', label: 'Capture a graph and save the palette', component: PaletteCaptureAGraphAndSaveThePaletteDoc },
        { id: 'palette-cancellation-and-lifetime', label: 'Cancellation and lifetime', component: PaletteCancellationAndLifetimeDoc }
    ] as { id: string; label: string; component: unknown }[]
};
