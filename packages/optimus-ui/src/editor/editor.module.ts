import { NgModule } from '@angular/core';
import { EditorRoot } from './editor';
import { EditorBlockControls, EditorBlockMenu, EditorBlockSubmenu } from './editor-block';
import { EditorContent } from './editor-content';
import {
    EditorBlockControlsDef,
    EditorBlockMenuDef,
    EditorBlockSubmenuDef,
    EditorContextToolbarDef,
    EditorContextToolbarMoreDef,
    EditorDocumentUploadDef,
    EditorDocumentUploadDropzoneDef,
    EditorDocumentUploadProgressDef,
    EditorImageUploadDef,
    EditorImageUploadDropzoneDef,
    EditorImageUploadProgressDef,
    EditorMentionMenuDef,
    EditorNavigatorMenuDef,
    EditorNavigatorTriggerDef,
    EditorRootDef,
    EditorSlashMenuDef,
    EditorTableCellMenuDef,
    EditorTableCellSubmenuDef,
    EditorTableColumnMenuDef,
    EditorTableColumnSubmenuDef,
    EditorTableControlsDef,
    EditorTableRowMenuDef,
    EditorTableRowSubmenuDef,
    EditorToolbarDef
} from './editor-defs';
import { EditorMentionMenu, EditorSlashMenu } from './editor-menus';
import { EditorNavigator, EditorNavigatorMenu, EditorNavigatorTrigger } from './editor-navigator';
import { EditorTableCellMenu, EditorTableCellSubmenu, EditorTableColumnMenu, EditorTableColumnSubmenu, EditorTableControls, EditorTableRowMenu, EditorTableRowSubmenu } from './editor-table';
import { EditorContextToolbar, EditorContextToolbarMore, EditorToolbar } from './editor-toolbar';
import { EditorDocumentUpload, EditorDocumentUploadDropzone, EditorDocumentUploadProgress, EditorImageUpload, EditorImageUploadDropzone, EditorImageUploadProgress } from './editor-upload';

const parts = [
    EditorRoot,
    EditorToolbar,
    EditorContent,
    EditorContextToolbar,
    EditorContextToolbarMore,
    EditorBlockControls,
    EditorBlockMenu,
    EditorBlockSubmenu,
    EditorSlashMenu,
    EditorMentionMenu,
    EditorImageUpload,
    EditorImageUploadDropzone,
    EditorImageUploadProgress,
    EditorDocumentUpload,
    EditorDocumentUploadDropzone,
    EditorDocumentUploadProgress,
    EditorTableControls,
    EditorTableColumnMenu,
    EditorTableColumnSubmenu,
    EditorTableRowMenu,
    EditorTableRowSubmenu,
    EditorTableCellMenu,
    EditorTableCellSubmenu,
    EditorNavigator,
    EditorNavigatorTrigger,
    EditorNavigatorMenu
];

const defs = [
    EditorRootDef,
    EditorToolbarDef,
    EditorContextToolbarDef,
    EditorContextToolbarMoreDef,
    EditorBlockControlsDef,
    EditorBlockMenuDef,
    EditorBlockSubmenuDef,
    EditorSlashMenuDef,
    EditorMentionMenuDef,
    EditorImageUploadDef,
    EditorImageUploadDropzoneDef,
    EditorImageUploadProgressDef,
    EditorDocumentUploadDef,
    EditorDocumentUploadDropzoneDef,
    EditorDocumentUploadProgressDef,
    EditorTableControlsDef,
    EditorTableColumnMenuDef,
    EditorTableColumnSubmenuDef,
    EditorTableRowMenuDef,
    EditorTableRowSubmenuDef,
    EditorTableCellMenuDef,
    EditorTableCellSubmenuDef,
    EditorNavigatorTriggerDef,
    EditorNavigatorMenuDef
];

/**
 * Every part and every slot template in one import, for applications that would rather not list
 * each standalone component. Importing the parts individually keeps the bundle leaner; see the
 * tree-shaking notes in the docs.
 *
 * @group Components
 */
@NgModule({
    imports: [...parts, ...defs],
    exports: [...parts, ...defs]
})
export class EditorModule {}
