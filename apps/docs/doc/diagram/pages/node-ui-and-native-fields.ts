import { NodeUiAndNativeFieldsUsageDoc } from '@/doc/diagram/node-ui-and-native-fields/usage-doc';
import { NodeUiAndNativeFieldsUiCompositionDoc } from '@/doc/diagram/node-ui-and-native-fields/ui-composition-doc';
import { NodeUiAndNativeFieldsSwitchATemplateAndARegisteredComponentDoc } from '@/doc/diagram/node-ui-and-native-fields/switch-a-template-and-a-registered-component-doc';
import { NodeUiAndNativeFieldsProjectAContentShellDoc } from '@/doc/diagram/node-ui-and-native-fields/project-a-content-shell-doc';
import { NodeUiAndNativeFieldsPreserveNativeFormEditingDoc } from '@/doc/diagram/node-ui-and-native-fields/preserve-native-form-editing-doc';
import { NodeUiAndNativeFieldsBoundaryPortControlsDoc } from '@/doc/diagram/node-ui-and-native-fields/boundary-port-controls-doc';

/**
 * Page "Node UI and native fields" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/node-ui-and-native-fields/`.
 */
export const NODE_UI_AND_NATIVE_FIELDS_PAGE = {
    id: 'node-ui-and-native-fields',
    label: 'Node UI and native fields',
    group: 'customization',
    description: 'Register typed node templates or components while keeping geometry, native editing and saved state in the runtime.',
    children: [
        { id: 'node-ui-and-native-fields-usage', label: 'Usage', component: NodeUiAndNativeFieldsUsageDoc },
        { id: 'node-ui-and-native-fields-ui-composition', label: 'UI Composition', component: NodeUiAndNativeFieldsUiCompositionDoc },
        { id: 'node-ui-and-native-fields-switch-a-template-and-a-registered-component', label: 'Switch a template and a registered component', component: NodeUiAndNativeFieldsSwitchATemplateAndARegisteredComponentDoc },
        { id: 'node-ui-and-native-fields-project-a-content-shell', label: 'Project a content shell', component: NodeUiAndNativeFieldsProjectAContentShellDoc },
        { id: 'node-ui-and-native-fields-preserve-native-form-editing', label: 'Preserve native form editing', component: NodeUiAndNativeFieldsPreserveNativeFormEditingDoc },
        { id: 'node-ui-and-native-fields-boundary-port-controls', label: 'Boundary port controls', component: NodeUiAndNativeFieldsBoundaryPortControlsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
