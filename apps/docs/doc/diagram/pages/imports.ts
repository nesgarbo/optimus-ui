import { ImportsDiagnosticRowIdentityDoc } from '@/doc/diagram/imports/diagnostic-row-identity-doc';
import { ImportsEntryPointDoc } from '@/doc/diagram/imports/entry-point-doc';
import { ImportsModuleDoc } from '@/doc/diagram/imports/module-doc';
import { ImportsOptionalOwnershipDoc } from '@/doc/diagram/imports/optional-ownership-doc';
import { ImportsStylesDoc } from '@/doc/diagram/imports/styles-doc';
import { ImportsTypeEntryDoc } from '@/doc/diagram/imports/type-entry-doc';
import { ImportsUiImportsDoc } from '@/doc/diagram/imports/ui-imports-doc';

/**
 * Page "Imports" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/imports/`.
 */
export const IMPORTS_PAGE = {
    id: 'imports',
    label: 'Imports',
    group: 'reference',
    description: 'The single Diagram entry point, the type-only entry, the theme packages and what the base module includes.',
    children: [
        { id: 'imports-entry-point', label: 'Entry point', component: ImportsEntryPointDoc },
        { id: 'imports-type-entry', label: 'Types', component: ImportsTypeEntryDoc },
        { id: 'imports-module', label: 'What DiagramModule includes', component: ImportsModuleDoc },
        { id: 'imports-ui-imports', label: 'Editor parts', component: ImportsUiImportsDoc },
        { id: 'imports-styles', label: 'Styles and theme', component: ImportsStylesDoc },
        { id: 'imports-optional-ownership', label: 'Ownership of optional features', component: ImportsOptionalOwnershipDoc },
        { id: 'imports-diagnostic-row-identity', label: 'Diagnostic row identity', component: ImportsDiagnosticRowIdentityDoc }
    ] as { id: string; label: string; component: unknown }[]
};
