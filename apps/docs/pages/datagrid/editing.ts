import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgEditingOverviewDoc } from '@/doc/datagrid/sections/editing/overview-doc';
import { DgEditingAccessibilityDoc } from '@/doc/datagrid/sections/editing/accessibility-doc';
import { DgEditingAddRemoveDoc } from '@/doc/datagrid/sections/editing/add-remove-doc';
import { DgEditingApplyDoc } from '@/doc/datagrid/sections/editing/apply-doc';
import { DgEditingCellDoc } from '@/doc/datagrid/sections/editing/cell-doc';
import { DgEditingChangesDoc } from '@/doc/datagrid/sections/editing/changes-doc';
import { DgEditingEditorComponentsDoc } from '@/doc/datagrid/sections/editing/editor-components-doc';
import { DgEditingEditorsDoc } from '@/doc/datagrid/sections/editing/editors-doc';
import { DgEditingFromCodeDoc } from '@/doc/datagrid/sections/editing/from-code-doc';
import { DgEditingLockedCellsDoc } from '@/doc/datagrid/sections/editing/locked-cells-doc';
import { DgEditingOptionsDoc } from '@/doc/datagrid/sections/editing/options-doc';
import { DgEditingPasteDoc } from '@/doc/datagrid/sections/editing/paste-doc';
import { DgEditingRowDoc } from '@/doc/datagrid/sections/editing/row-doc';
import { DgEditingUndoRedoDoc } from '@/doc/datagrid/sections/editing/undo-redo-doc';
import { DgEditingValidationDoc } from '@/doc/datagrid/sections/editing/validation-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Editing - Optimus UI" header="DataGrid - Editing" description="Enter saves and Escape cancels. Use editing for data entry and for fixing records in place." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridEditingDemo {
    docs = [
        { id: 'overview', label: 'Editing', component: DgEditingOverviewDoc },
        { id: 'accessibility', label: 'Editing Accessibility', component: DgEditingAccessibilityDoc },
        { id: 'add-remove', label: 'Add and Remove Rows', component: DgEditingAddRemoveDoc },
        { id: 'apply', label: 'Applying Changes', component: DgEditingApplyDoc },
        { id: 'cell', label: 'Cell Edit', component: DgEditingCellDoc },
        { id: 'changes', label: 'Unsaved Changes', component: DgEditingChangesDoc },
        { id: 'editor-components', label: 'Editor Components', component: DgEditingEditorComponentsDoc },
        { id: 'editors', label: 'Custom Editors', component: DgEditingEditorsDoc },
        { id: 'from-code', label: 'Editing from Code', component: DgEditingFromCodeDoc },
        { id: 'locked-cells', label: 'Read-only Cells', component: DgEditingLockedCellsDoc },
        { id: 'options', label: 'Options and Events', component: DgEditingOptionsDoc },
        { id: 'paste', label: 'Pasting into Cells', component: DgEditingPasteDoc },
        { id: 'row', label: 'Row Edit', component: DgEditingRowDoc },
        { id: 'undo-redo', label: 'Undo and Redo', component: DgEditingUndoRedoDoc },
        { id: 'validation', label: 'Validation', component: DgEditingValidationDoc }
    ];
}
