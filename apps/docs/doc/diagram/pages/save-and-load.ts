import { SaveAndLoadCheckpointDoc } from '@/doc/diagram/save-and-load/checkpoint-doc';
import { SaveAndLoadLoadDoc } from '@/doc/diagram/save-and-load/load-doc';
import { SaveAndLoadMigrationDoc } from '@/doc/diagram/save-and-load/migration-doc';
import { SaveAndLoadNativeJsonDoc } from '@/doc/diagram/save-and-load/native-json-doc';
import { SaveAndLoadPanelDoc } from '@/doc/diagram/save-and-load/panel-doc';
import { SaveAndLoadRecoveryDoc } from '@/doc/diagram/save-and-load/recovery-doc';
import { SaveAndLoadUiCompositionDoc } from '@/doc/diagram/save-and-load/ui-composition-doc';
import { SaveAndLoadUsageDoc } from '@/doc/diagram/save-and-load/usage-doc';

/**
 * Page "Save and Load" of the Diagram docs (data). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/save-and-load/`.
 */
export const SAVE_AND_LOAD_PAGE = {
    id: 'save-and-load',
    label: 'Save and Load',
    group: 'data',
    description: 'Round-trip native JSON, acknowledge exact save checkpoints and recover application content without losing payloads.',
    children: [
        { id: 'save-and-load-usage', label: 'Usage', component: SaveAndLoadUsageDoc },
        { id: 'save-and-load-ui-composition', label: 'UI Composition', component: SaveAndLoadUiCompositionDoc },
        { id: 'save-and-load-panel', label: 'Use the copied persistence panel', component: SaveAndLoadPanelDoc },
        { id: 'save-and-load-native-json', label: 'Export and import native JSON', component: SaveAndLoadNativeJsonDoc },
        { id: 'save-and-load-checkpoint', label: 'Save an exact checkpoint through your application', component: SaveAndLoadCheckpointDoc },
        { id: 'save-and-load-load', label: 'Load, cancel and handle stale work', component: SaveAndLoadLoadDoc },
        { id: 'save-and-load-recovery', label: 'Recover missing application content', component: SaveAndLoadRecoveryDoc },
        { id: 'save-and-load-migration', label: 'Register application-defined migration envelopes', component: SaveAndLoadMigrationDoc }
    ] as { id: string; label: string; component: unknown }[]
};
