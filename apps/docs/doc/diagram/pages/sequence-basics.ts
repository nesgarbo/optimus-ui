import { SequenceBasicsUsageDoc } from '@/doc/diagram/sequence-basics/usage-doc';
import { SequenceBasicsSmallExchangeDoc } from '@/doc/diagram/sequence-basics/small-exchange-doc';
import { SequenceBasicsMessagesExecutionsDoc } from '@/doc/diagram/sequence-basics/messages-executions-doc';
import { SequenceBasicsLifetimeMessagesDoc } from '@/doc/diagram/sequence-basics/lifetime-messages-doc';
import { SequenceBasicsIdentityReferenceDoc } from '@/doc/diagram/sequence-basics/identity-reference-doc';
import { SequenceBasicsEditingReferenceDoc } from '@/doc/diagram/sequence-basics/editing-reference-doc';

/**
 * Page "Sequence Basics" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/sequence-basics/`.
 */
export const SEQUENCE_BASICS_PAGE = {
    id: 'sequence-basics',
    label: 'Sequence Basics',
    group: 'notations',
    description: 'Author participants, messages, stable occurrences and activation boundaries in an explicit Interaction.',
    children: [
        { id: 'sequence-basics-usage', label: 'Usage', component: SequenceBasicsUsageDoc },
        { id: 'sequence-basics-small-exchange', label: 'Start with a small exchange', component: SequenceBasicsSmallExchangeDoc },
        { id: 'sequence-basics-messages-executions', label: 'Bind messages and activations to occurrences', component: SequenceBasicsMessagesExecutionsDoc },
        { id: 'sequence-basics-lifetime-messages', label: 'Describe creation and destruction', component: SequenceBasicsLifetimeMessagesDoc },
        { id: 'sequence-basics-identity-reference', label: 'Identity and ownership reference', component: SequenceBasicsIdentityReferenceDoc },
        { id: 'sequence-basics-editing-reference', label: 'Editing API and form ownership', component: SequenceBasicsEditingReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
