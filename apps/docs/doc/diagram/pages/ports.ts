import { PortsUsageDoc } from '@/doc/diagram/ports/usage-doc';
import { PortsFixedAndProportionalPositionsDoc } from '@/doc/diagram/ports/fixed-and-proportional-positions-doc';
import { PortsCustomBoundaryControlsDoc } from '@/doc/diagram/ports/custom-boundary-controls-doc';
import { PortsPointerAcquisitionAndKeyboardInputDoc } from '@/doc/diagram/ports/pointer-acquisition-and-keyboard-input-doc';
import { PortsDirectionAndConnectionTypeDoc } from '@/doc/diagram/ports/direction-and-connection-type-doc';
import { PortsCapacityDoc } from '@/doc/diagram/ports/capacity-doc';
import { PortsUpdateOrRemoveAnOccupiedPortDoc } from '@/doc/diagram/ports/update-or-remove-an-occupied-port-doc';
import { PortsControlsAndResetDoc } from '@/doc/diagram/ports/controls-and-reset-doc';

/**
 * Page "Ports" of the Diagram docs (nodes). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/ports/`.
 */
export const PORTS_PAGE = {
    id: 'ports',
    label: 'Ports',
    group: 'nodes',
    description: 'Place fixed, proportional and measured ports, constrain connections, and update occupied ports with explicit policies.',
    children: [
        { id: 'ports-usage', label: 'Usage', component: PortsUsageDoc },
        { id: 'ports-fixed-and-proportional-positions', label: 'Fixed and proportional positions', component: PortsFixedAndProportionalPositionsDoc },
        { id: 'ports-custom-boundary-controls', label: 'Custom boundary controls', component: PortsCustomBoundaryControlsDoc },
        { id: 'ports-pointer-acquisition-and-keyboard-input', label: 'Pointer acquisition and keyboard input', component: PortsPointerAcquisitionAndKeyboardInputDoc },
        { id: 'ports-direction-and-connection-type', label: 'Direction and connection type', component: PortsDirectionAndConnectionTypeDoc },
        { id: 'ports-capacity', label: 'Capacity', component: PortsCapacityDoc },
        { id: 'ports-update-or-remove-an-occupied-port', label: 'Update or remove an occupied port', component: PortsUpdateOrRemoveAnOccupiedPortDoc },
        { id: 'ports-controls-and-reset', label: 'Controls and reset', component: PortsControlsAndResetDoc }
    ] as { id: string; label: string; component: unknown }[]
};
