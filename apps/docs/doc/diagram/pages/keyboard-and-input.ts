import { KeyboardAndInputConnectionsDoc } from '@/doc/diagram/keyboard-and-input/connections-doc';
import { KeyboardAndInputGraphKeysDoc } from '@/doc/diagram/keyboard-and-input/graph-keys-doc';
import { KeyboardAndInputLabelsAndHandlesDoc } from '@/doc/diagram/keyboard-and-input/labels-and-handles-doc';
import { KeyboardAndInputNativeControlsDoc } from '@/doc/diagram/keyboard-and-input/native-controls-doc';
import { KeyboardAndInputRegistryShortcutsDoc } from '@/doc/diagram/keyboard-and-input/registry-shortcuts-doc';
import { KeyboardAndInputUsageDoc } from '@/doc/diagram/keyboard-and-input/usage-doc';

/**
 * Page "Keyboard and input" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/keyboard-and-input/`.
 */
export const KEYBOARD_AND_INPUT_PAGE = {
    id: 'keyboard-and-input',
    label: 'Keyboard and input',
    group: 'reference',
    description: 'Graph navigation, authoring shortcuts, native editors and pointer ownership.',
    children: [
        { id: 'keyboard-and-input-usage', label: 'Usage', component: KeyboardAndInputUsageDoc },
        { id: 'keyboard-and-input-graph-keys', label: 'Viewport graph keys', component: KeyboardAndInputGraphKeysDoc },
        { id: 'keyboard-and-input-registry-shortcuts', label: 'Registry shortcuts', component: KeyboardAndInputRegistryShortcutsDoc },
        { id: 'keyboard-and-input-labels-and-handles', label: 'Labels and transform handles', component: KeyboardAndInputLabelsAndHandlesDoc },
        { id: 'keyboard-and-input-connections', label: 'Connections, handles and menus', component: KeyboardAndInputConnectionsDoc },
        { id: 'keyboard-and-input-native-controls', label: 'Native controls and pointer input', component: KeyboardAndInputNativeControlsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
