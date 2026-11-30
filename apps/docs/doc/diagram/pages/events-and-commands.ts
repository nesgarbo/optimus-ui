import { EventsAndCommandsCommandsAndHistoryDoc } from '@/doc/diagram/events-and-commands/commands-and-history-doc';
import { EventsAndCommandsObserversDoc } from '@/doc/diagram/events-and-commands/observers-doc';
import { EventsAndCommandsResultStatusDoc } from '@/doc/diagram/events-and-commands/result-status-doc';
import { EventsAndCommandsStoreConstructionDoc } from '@/doc/diagram/events-and-commands/store-construction-doc';
import { EventsAndCommandsTransactionsDoc } from '@/doc/diagram/events-and-commands/transactions-doc';
import { EventsAndCommandsUsageDoc } from '@/doc/diagram/events-and-commands/usage-doc';

/**
 * Page "Events and commands" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/events-and-commands/`.
 */
export const EVENTS_AND_COMMANDS_PAGE = {
    id: 'events-and-commands',
    label: 'Events and commands',
    group: 'reference',
    description: 'Store transactions, controlled proposals, editor commands and observable results.',
    children: [
        { id: 'events-and-commands-usage', label: 'Usage', component: EventsAndCommandsUsageDoc },
        { id: 'events-and-commands-store-construction', label: 'Store construction and authority', component: EventsAndCommandsStoreConstructionDoc },
        { id: 'events-and-commands-transactions', label: 'Transaction and command fields', component: EventsAndCommandsTransactionsDoc },
        { id: 'events-and-commands-result-status', label: 'Result status and controlled mode', component: EventsAndCommandsResultStatusDoc },
        { id: 'events-and-commands-observers', label: 'Observers and Angular outputs', component: EventsAndCommandsObserversDoc },
        { id: 'events-and-commands-commands-and-history', label: 'Commands, availability and history', component: EventsAndCommandsCommandsAndHistoryDoc }
    ] as { id: string; label: string; component: unknown }[]
};
