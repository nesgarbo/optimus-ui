import { SelectionUsageDoc } from '@/doc/diagram/selection/usage-doc';
import { SelectionSelectOneOrSeveralItemsDoc } from '@/doc/diagram/selection/select-one-or-several-items-doc';
import { SelectionNavigateWithoutSelectingDoc } from '@/doc/diagram/selection/navigate-without-selecting-doc';
import { SelectionCancellationAndLimitsDoc } from '@/doc/diagram/selection/cancellation-and-limits-doc';

/**
 * Page "Selection" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/selection/`.
 */
export const SELECTION_PAGE = {
    id: 'selection',
    label: 'Selection',
    group: 'interaction',
    description: 'Select nodes and connectors with pointer, marquee or application commands, and keep keyboard focus separate.',
    children: [
        { id: 'selection-usage', label: 'Usage', component: SelectionUsageDoc },
        { id: 'selection-select-one-or-several-items', label: 'Select one or several items', component: SelectionSelectOneOrSeveralItemsDoc },
        { id: 'selection-navigate-without-selecting', label: 'Navigate without selecting', component: SelectionNavigateWithoutSelectingDoc },
        { id: 'selection-cancellation-and-limits', label: 'Cancellation and limits', component: SelectionCancellationAndLimitsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
