import { SequenceFragmentsUsageDoc } from '@/doc/diagram/sequence-fragments/usage-doc';
import { SequenceFragmentsAlternativeDoc } from '@/doc/diagram/sequence-fragments/alternative-doc';
import { SequenceFragmentsLoopOperatorsDoc } from '@/doc/diagram/sequence-fragments/loop-operators-doc';
import { SequenceFragmentsNestedFragmentsDoc } from '@/doc/diagram/sequence-fragments/nested-fragments-doc';
import { SequenceFragmentsFragmentReuseDoc } from '@/doc/diagram/sequence-fragments/fragment-reuse-doc';
import { SequenceFragmentsReferenceDoc } from '@/doc/diagram/sequence-fragments/reference-doc';

/**
 * Page "Sequence Fragments" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/sequence-fragments/`.
 */
export const SEQUENCE_FRAGMENTS_PAGE = {
    id: 'sequence-fragments',
    label: 'Sequence Fragments',
    group: 'notations',
    description: 'Author alternatives, loops, nested operand ownership and self-contained Interaction reuse.',
    children: [
        { id: 'sequence-fragments-usage', label: 'Usage', component: SequenceFragmentsUsageDoc },
        { id: 'sequence-fragments-alternative', label: 'Choose alternative outcomes', component: SequenceFragmentsAlternativeDoc },
        { id: 'sequence-fragments-loop-operators', label: 'Describe a loop and compare operators', component: SequenceFragmentsLoopOperatorsDoc },
        { id: 'sequence-fragments-nested-fragments', label: 'Nest fragments and transfer complete contents', component: SequenceFragmentsNestedFragmentsDoc },
        { id: 'sequence-fragments-fragment-reuse', label: 'Capture a self-contained fragment', component: SequenceFragmentsFragmentReuseDoc },
        { id: 'sequence-fragments-reference', label: 'Fragment and operand reference', component: SequenceFragmentsReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
