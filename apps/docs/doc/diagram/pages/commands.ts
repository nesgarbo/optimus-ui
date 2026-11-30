import { CommandsUsageDoc } from '@/doc/diagram/commands/usage-doc';
import { CommandsUseBuiltInActionsAndCurrentAvailabilityDoc } from '@/doc/diagram/commands/use-built-in-actions-and-current-availability-doc';
import { CommandsResolveAUsefulCustomActionDoc } from '@/doc/diagram/commands/resolve-a-useful-custom-action-doc';
import { CommandsChooseShortcutOwnershipDoc } from '@/doc/diagram/commands/choose-shortcut-ownership-doc';

/**
 * Page "Commands" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/commands/`.
 */
export const COMMANDS_PAGE = {
    id: 'commands',
    label: 'Commands',
    group: 'interaction',
    description: 'Use built-in Diagram actions and add a policy-aware resolved command with a keyboard shortcut.',
    children: [
        { id: 'commands-usage', label: 'Usage', component: CommandsUsageDoc },
        { id: 'commands-use-built-in-actions-and-current-availability', label: 'Use built-in actions and current availability', component: CommandsUseBuiltInActionsAndCurrentAvailabilityDoc },
        { id: 'commands-resolve-a-useful-custom-action', label: 'Resolve a useful custom action', component: CommandsResolveAUsefulCustomActionDoc },
        { id: 'commands-choose-shortcut-ownership', label: 'Choose shortcut ownership', component: CommandsChooseShortcutOwnershipDoc }
    ] as { id: string; label: string; component: unknown }[]
};
