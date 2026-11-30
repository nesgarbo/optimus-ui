import { RackBuilderConfigureTwoHardwareRacksDoc } from '@/doc/diagram/rack-builder/configure-two-hardware-racks-doc';
import { RackBuilderDiscretePlacementAndOwnershipDoc } from '@/doc/diagram/rack-builder/discrete-placement-and-ownership-doc';
import { RackBuilderCapacityHistoryAndResetDoc } from '@/doc/diagram/rack-builder/capacity-history-and-reset-doc';
import { RackBuilderCopyAndCustomizeDoc } from '@/doc/diagram/rack-builder/copy-and-customize-doc';
import { RackBuilderKeyboardAndLifecycleDoc } from '@/doc/diagram/rack-builder/keyboard-and-lifecycle-doc';

/**
 * Page "Rack Builder" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/rack-builder/`.
 */
export const RACK_BUILDER_PAGE = {
    id: 'rack-builder',
    label: 'Rack Builder',
    group: 'examples',
    description: 'Mount fictional hardware in numbered 16U racks and track space and sample draw.',
    children: [
        { id: 'rack-builder-configure-two-hardware-racks', label: 'Configure two hardware racks', component: RackBuilderConfigureTwoHardwareRacksDoc },
        { id: 'rack-builder-discrete-placement-and-ownership', label: 'Discrete placement and ownership', component: RackBuilderDiscretePlacementAndOwnershipDoc },
        { id: 'rack-builder-capacity-history-and-reset', label: 'Capacity, history and reset', component: RackBuilderCapacityHistoryAndResetDoc },
        { id: 'rack-builder-copy-and-customize', label: 'Copy and customize', component: RackBuilderCopyAndCustomizeDoc },
        { id: 'rack-builder-keyboard-and-lifecycle', label: 'Keyboard and lifecycle', component: RackBuilderKeyboardAndLifecycleDoc }
    ] as { id: string; label: string; component: unknown }[]
};
