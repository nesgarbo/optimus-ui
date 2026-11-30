import { EditorCompositionUsageDoc } from '@/doc/diagram/editor-composition/usage-doc';
import { EditorCompositionUiCompositionDoc } from '@/doc/diagram/editor-composition/ui-composition-doc';
import { EditorCompositionStartWithSuppliedRegionsDoc } from '@/doc/diagram/editor-composition/start-with-supplied-regions-doc';
import { EditorCompositionReplaceAPanelAndOmitUnusedRegionsDoc } from '@/doc/diagram/editor-composition/replace-a-panel-and-omit-unused-regions-doc';
import { EditorCompositionUseControlsWithoutTheShellDoc } from '@/doc/diagram/editor-composition/use-controls-without-the-shell-doc';

/**
 * Page "Editor composition" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/editor-composition/`.
 */
export const EDITOR_COMPOSITION_PAGE = {
    id: 'editor-composition',
    label: 'Editor composition',
    group: 'customization',
    description: 'Arrange supplied, replaced and omitted editor regions around one Diagram root.',
    children: [
        { id: 'editor-composition-usage', label: 'Usage', component: EditorCompositionUsageDoc },
        { id: 'editor-composition-ui-composition', label: 'UI Composition', component: EditorCompositionUiCompositionDoc },
        { id: 'editor-composition-start-with-supplied-regions', label: 'Start with supplied regions', component: EditorCompositionStartWithSuppliedRegionsDoc },
        { id: 'editor-composition-replace-a-panel-and-omit-unused-regions', label: 'Replace a panel and omit unused regions', component: EditorCompositionReplaceAPanelAndOmitUnusedRegionsDoc },
        { id: 'editor-composition-use-controls-without-the-shell', label: 'Use controls without the shell', component: EditorCompositionUseControlsWithoutTheShellDoc }
    ] as { id: string; label: string; component: unknown }[]
};
