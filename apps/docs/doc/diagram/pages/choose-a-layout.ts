import { ChooseALayoutChooseByGraphDoc } from '@/doc/diagram/choose-a-layout/choose-by-graph-doc';
import { ChooseALayoutDirectiveDoc } from '@/doc/diagram/choose-a-layout/directive-doc';
import { ChooseALayoutPlacementRoutingDoc } from '@/doc/diagram/choose-a-layout/placement-routing-doc';
import { ChooseALayoutScopeConstraintsDoc } from '@/doc/diagram/choose-a-layout/scope-constraints-doc';
import { ChooseALayoutCapabilitiesDoc } from '@/doc/diagram/choose-a-layout/capabilities-doc';

/**
 * Page "Choose a Layout" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/choose-a-layout/`.
 */
export const CHOOSE_A_LAYOUT_PAGE = {
    id: 'choose-a-layout',
    label: 'Choose a Layout',
    group: 'layouts',
    description: 'Choose node placement by graph topology, required data and the layout’s constraints.',
    children: [
        { id: 'choose-a-layout-choose-by-graph', label: 'Choose by graph and use case', component: ChooseALayoutChooseByGraphDoc },
        { id: 'choose-a-layout-directive', label: 'Add the optional Angular directive', component: ChooseALayoutDirectiveDoc },
        { id: 'choose-a-layout-placement-routing', label: 'Separate placement, arrangement and routing', component: ChooseALayoutPlacementRoutingDoc },
        { id: 'choose-a-layout-scope-constraints', label: 'Understand scope and constraints', component: ChooseALayoutScopeConstraintsDoc },
        { id: 'choose-a-layout-capabilities', label: 'Compare capabilities and resource caps', component: ChooseALayoutCapabilitiesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
