import { CopiedUiPartsActionsDoc } from '@/doc/diagram/copied-ui-parts/actions-doc';
import { CopiedUiPartsExploreDoc } from '@/doc/diagram/copied-ui-parts/explore-doc';
import { CopiedUiPartsInspectorDoc } from '@/doc/diagram/copied-ui-parts/inspector-doc';
import { CopiedUiPartsLayoutDoc } from '@/doc/diagram/copied-ui-parts/layout-doc';
import { CopiedUiPartsModelsDoc } from '@/doc/diagram/copied-ui-parts/models-doc';
import { CopiedUiPartsNotationsDoc } from '@/doc/diagram/copied-ui-parts/notations-doc';
import { CopiedUiPartsOutputDoc } from '@/doc/diagram/copied-ui-parts/output-doc';
import { CopiedUiPartsPaletteDoc } from '@/doc/diagram/copied-ui-parts/palette-doc';
import { CopiedUiPartsPersistenceDoc } from '@/doc/diagram/copied-ui-parts/persistence-doc';
import { CopiedUiPartsProjectionDoc } from '@/doc/diagram/copied-ui-parts/projection-doc';
import { CopiedUiPartsRequirementsDoc } from '@/doc/diagram/copied-ui-parts/requirements-doc';
import { CopiedUiPartsShellDoc } from '@/doc/diagram/copied-ui-parts/shell-doc';
import { CopiedUiPartsTextsDoc } from '@/doc/diagram/copied-ui-parts/texts-doc';
import { CopiedUiPartsToolbarDoc } from '@/doc/diagram/copied-ui-parts/toolbar-doc';
import { CopiedUiPartsTryTheEditorDoc } from '@/doc/diagram/copied-ui-parts/try-the-editor-doc';
import { CopiedUiPartsUsageDoc } from '@/doc/diagram/copied-ui-parts/usage-doc';
import { CopiedUiPartsWorkspaceDoc } from '@/doc/diagram/copied-ui-parts/workspace-doc';
import { CopiedUiPartsXmlDoc } from '@/doc/diagram/copied-ui-parts/xml-doc';

/**
 * Page "UI Parts" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/copied-ui-parts/`.
 */
export const COPIED_UI_PARTS_PAGE = {
    id: 'copied-ui-parts',
    label: 'UI Parts',
    group: 'reference',
    description: 'Try the editor parts, then find their selectors, required ancestors, bindings and projection regions.',
    children: [
        { id: 'copied-ui-parts-usage', label: 'Usage', component: CopiedUiPartsUsageDoc },
        { id: 'copied-ui-parts-try-the-editor', label: 'Try the editor parts', component: CopiedUiPartsTryTheEditorDoc },
        { id: 'copied-ui-parts-requirements', label: 'Imports and required context', component: CopiedUiPartsRequirementsDoc },
        { id: 'copied-ui-parts-shell', label: 'Shell and canvas parts', component: CopiedUiPartsShellDoc },
        { id: 'copied-ui-parts-toolbar', label: 'Toolbar and view parts', component: CopiedUiPartsToolbarDoc },
        { id: 'copied-ui-parts-actions', label: 'Action parts', component: CopiedUiPartsActionsDoc },
        { id: 'copied-ui-parts-inspector', label: 'Inspector parts', component: CopiedUiPartsInspectorDoc },
        { id: 'copied-ui-parts-workspace', label: 'Workspace parts', component: CopiedUiPartsWorkspaceDoc },
        { id: 'copied-ui-parts-explore', label: 'Explorer, overview and swimlane parts', component: CopiedUiPartsExploreDoc },
        { id: 'copied-ui-parts-palette', label: 'Palette parts', component: CopiedUiPartsPaletteDoc },
        { id: 'copied-ui-parts-persistence', label: 'Persistence parts', component: CopiedUiPartsPersistenceDoc },
        { id: 'copied-ui-parts-output', label: 'Output parts', component: CopiedUiPartsOutputDoc },
        { id: 'copied-ui-parts-layout', label: 'Layout settings', component: CopiedUiPartsLayoutDoc },
        { id: 'copied-ui-parts-notations', label: 'Notation parts', component: CopiedUiPartsNotationsDoc },
        { id: 'copied-ui-parts-xml', label: 'BPMN XML parts', component: CopiedUiPartsXmlDoc },
        { id: 'copied-ui-parts-projection', label: 'Projection and readable state', component: CopiedUiPartsProjectionDoc },
        { id: 'copied-ui-parts-models', label: 'Inherited model state and actions', component: CopiedUiPartsModelsDoc },
        { id: 'copied-ui-parts-texts', label: 'Texts', component: CopiedUiPartsTextsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
