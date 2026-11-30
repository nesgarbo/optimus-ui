import { SymbolsUsageDoc } from '@/doc/diagram/symbols/usage-doc';
import { SymbolsBuiltInFamiliesDoc } from '@/doc/diagram/symbols/built-in-families-doc';
import { SymbolsAnOriginalReusableSymbolDoc } from '@/doc/diagram/symbols/an-original-reusable-symbol-doc';
import { SymbolsSupportedSvgAndPngAssetsDoc } from '@/doc/diagram/symbols/supported-svg-and-png-assets-doc';

/**
 * Page "Symbols" of the Diagram docs (nodes). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/symbols/`.
 */
export const SYMBOLS_PAGE = {
    id: 'symbols',
    label: 'Symbols',
    group: 'nodes',
    description: 'Browse built-in drawings, define a reusable symbol, and load supported SVG and embedded PNG artwork.',
    children: [
        { id: 'symbols-usage', label: 'Usage', component: SymbolsUsageDoc },
        { id: 'symbols-built-in-families', label: 'Built-in families', component: SymbolsBuiltInFamiliesDoc },
        { id: 'symbols-an-original-reusable-symbol', label: 'An original reusable symbol', component: SymbolsAnOriginalReusableSymbolDoc },
        { id: 'symbols-supported-svg-and-png-assets', label: 'Supported SVG and PNG assets', component: SymbolsSupportedSvgAndPngAssetsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
