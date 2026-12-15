import { Injectable } from '@angular/core';
import { style } from '@openng/optimus-ui-styles/editor';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => [
        'p-editor p-component',
        {
            'p-editor-disabled': instance.$disabled(),
            'p-editor-readonly': instance.readonly(),
            'p-editor-block-mode': instance.mode() === 'block'
        }
    ]
};

@Injectable()
export class EditorStyle extends BaseStyle {
    name = 'editor';

    style = style;

    classes = classes;
}

/**
 *
 * Editor is a rich text editor on its own document engine with a classic toolbar, Notion-style blocks,
 * markdown input rules and a fully template-driven UI.
 *
 * [Live Demo](https://optimus.openng.org/editor/)
 *
 * @module editorstyle
 *
 */
export enum EditorClasses {
    /** Class name of the root element */
    root = 'p-editor',
    /** Class name of the toolbar element */
    toolbar = 'p-editor-toolbar',
    /** Class name of the body element */
    body = 'p-editor-body',
    /** Class name of the content element */
    content = 'p-editor-content',
    /** Class name of a block in block mode */
    block = 'p-editor-block',
    /** Class name of a block's content in block mode */
    blockContent = 'p-editor-block-content',
    /** Class name of the block controls element */
    blockControls = 'p-editor-block-controls',
    /** Class name of the block drop indicator element */
    blockDropIndicator = 'p-editor-block-drop-indicator',
    /** Class name of a block placeholder element */
    blockPlaceholder = 'p-editor-block-placeholder',
    /** Class name of the navigator element */
    navigator = 'p-editor-navigator',
    /** Class name of a navigator bar element */
    navigatorBar = 'p-editor-navigator-bar',
    /** Class name of the navigator popover element */
    navigatorPopover = 'p-editor-navigator-popover',
    /** Class name of the context toolbar element */
    contextToolbar = 'p-editor-context-toolbar',
    /** Class name of a popover menu element */
    popoverMenu = 'p-editor-popover-menu',
    /** Class name of a popover submenu element */
    popoverSubmenu = 'p-editor-popover-submenu',
    /** Class name of the placeholder element */
    placeholder = 'p-editor-placeholder',
    /** Class name of the table selection outline element */
    tableSelectionOutline = 'p-editor-table-selection-outline',
    /** Class name of a table trigger element */
    tableTrigger = 'p-editor-table-trigger',
    /** Class name of the table cell trigger element */
    tableTriggerCell = 'p-editor-table-trigger-cell',
    /** Class name of the table column trigger element */
    tableTriggerCol = 'p-editor-table-trigger-col',
    /** Class name of the table row trigger element */
    tableTriggerRow = 'p-editor-table-trigger-row',
    /** Class name of a table add button element */
    tableAdd = 'p-editor-table-add',
    /** Class name of the add column button element */
    tableAddCol = 'p-editor-table-add-col',
    /** Class name of the add row button element */
    tableAddRow = 'p-editor-table-add-row',
    /** Class name of the mention typing decoration */
    mentionTyping = 'p-editor-mention-typing',
    /** Class name of a mention chip */
    mention = 'p-editor-mention',
    /** Class name of the slash typing decoration */
    slashTyping = 'p-editor-slash-typing',
    /** Class name of the preserved selection decoration */
    selection = 'p-editor-selection',
    /** Class name of the image upload placeholder element */
    imageUploadPlaceholder = 'p-editor-image-upload-placeholder',
    /** Class name of the document upload placeholder element */
    documentUploadPlaceholder = 'p-editor-document-upload-placeholder',
    /** Class name of an upload overlay element */
    upload = 'p-editor-upload',
    /** Class name of an upload dropzone element */
    uploadDropzone = 'p-editor-upload-dropzone',
    /** Class name of an upload progress element */
    uploadProgress = 'p-editor-upload-progress',
    /** Class name of the hidden native file input element */
    fileInput = 'p-editor-file-input'
}

export interface EditorStyle extends BaseStyle {}
