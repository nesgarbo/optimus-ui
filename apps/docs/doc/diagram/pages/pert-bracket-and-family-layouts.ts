import { PertBracketAndFamilyLayoutsUsageDoc } from '@/doc/diagram/pert-bracket-and-family-layouts/usage-doc';
import { PertBracketAndFamilyLayoutsPertDoc } from '@/doc/diagram/pert-bracket-and-family-layouts/pert-doc';
import { PertBracketAndFamilyLayoutsBracketDoc } from '@/doc/diagram/pert-bracket-and-family-layouts/bracket-doc';
import { PertBracketAndFamilyLayoutsFamilyDoc } from '@/doc/diagram/pert-bracket-and-family-layouts/family-doc';
import { PertBracketAndFamilyLayoutsLimitsDoc } from '@/doc/diagram/pert-bracket-and-family-layouts/limits-doc';

/**
 * Page "PERT, Bracket and Family Layouts" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/pert-bracket-and-family-layouts/`.
 */
export const PERT_BRACKET_AND_FAMILY_LAYOUTS_PAGE = {
    id: 'pert-bracket-and-family-layouts',
    label: 'PERT, Bracket and Family Layouts',
    group: 'layouts',
    description: 'Supply explicit dependency, advancement and union data without asking layout to infer domain semantics.',
    children: [
        { id: 'pert-bracket-and-family-layouts-usage', label: 'Usage', component: PertBracketAndFamilyLayoutsUsageDoc },
        { id: 'pert-bracket-and-family-layouts-pert', label: 'PERT dependencies', component: PertBracketAndFamilyLayoutsPertDoc },
        { id: 'pert-bracket-and-family-layouts-bracket', label: 'Tournament bracket', component: PertBracketAndFamilyLayoutsBracketDoc },
        { id: 'pert-bracket-and-family-layouts-family', label: 'Family relationships', component: PertBracketAndFamilyLayoutsFamilyDoc },
        { id: 'pert-bracket-and-family-layouts-limits', label: 'Options, pins and limits', component: PertBracketAndFamilyLayoutsLimitsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
