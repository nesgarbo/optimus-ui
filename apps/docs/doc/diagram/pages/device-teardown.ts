import { DeviceTeardownExploreDoc } from '@/doc/diagram/device-teardown/explore-an-original-tablet-doc';
import { DeviceTeardownOwnershipDoc } from '@/doc/diagram/device-teardown/model-session-and-host-ownership-doc';
import { DeviceTeardownMotionDoc } from '@/doc/diagram/device-teardown/motion-and-lifecycle-doc';
import { DeviceTeardownKeyboardDoc } from '@/doc/diagram/device-teardown/keyboard-and-source-doc';
import { DeviceTeardownLimitsDoc } from '@/doc/diagram/device-teardown/customize-and-limits-doc';

/**
 * Page "Device Teardown" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/device-teardown/`.
 */
export const DEVICE_TEARDOWN_PAGE = {
    id: 'device-teardown',
    label: 'Device Teardown',
    group: 'examples',
    description: 'Separate the parts of an original tablet, inspect their roles and install them in an authored assembly sequence.',
    children: [
        { id: 'device-teardown-explore-an-original-tablet', label: 'Explore an original tablet', component: DeviceTeardownExploreDoc },
        { id: 'device-teardown-model-session-and-host-ownership', label: 'Model, session and host ownership', component: DeviceTeardownOwnershipDoc },
        { id: 'device-teardown-motion-and-lifecycle', label: 'Motion and lifecycle', component: DeviceTeardownMotionDoc },
        { id: 'device-teardown-keyboard-and-source', label: 'Keyboard and copied source', component: DeviceTeardownKeyboardDoc },
        { id: 'device-teardown-customize-and-limits', label: 'Customize and limits', component: DeviceTeardownLimitsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
