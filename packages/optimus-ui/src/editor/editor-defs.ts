import { Directive, inject, TemplateRef } from '@angular/core';
import type {
    CaretPosition,
    TableOverlayRect,
    EditorBlockMenuCommands,
    EditorCommands,
    EditorFormatState,
    EditorHeadingEntry,
    EditorMentionCommands,
    EditorPluginCommands,
    EditorSlashMenuCommands,
    EditorSubmenu,
    EditorTableCellCommands,
    EditorTableColumnCommands,
    EditorTableControlsCommands,
    EditorTableRowCommands,
    EditorValue,
    UploadSlotEntry
} from '@openng/optimus-ui/types/editor';

/**
 * Every slot template is handed the whole surface as `$implicit` as well as one variable per field,
 * so both binding styles work: `let-commands="commands"` names what it needs, and
 * `*pEditorToolbarDef="let ctx"` takes the object.
 */
export type SlotContext<T> = T & {
    /**
     * The whole slot surface, for the `let ctx` binding style.
     */
    $implicit: T;
};

/**
 * Slot props of `p-editor-root`.
 *
 * @group Interface
 */
export interface EditorRootSlotProps {
    /**
     * The formatting snapshot at the current selection.
     */
    state: EditorFormatState;
    /**
     * The imperative command surface.
     */
    commands: EditorCommands;
    /**
     * Commands contributed by plugins, namespaced by plugin name.
     */
    pluginCommands: EditorPluginCommands;
    /**
     * The document's heading outline.
     */
    headings: EditorHeadingEntry[];
    /**
     * The bound value.
     */
    value: EditorValue | undefined;
    /**
     * Whether editing is disabled.
     */
    disabled: boolean;
    /**
     * Whether the editor is read-only.
     */
    readonly: boolean;
    /**
     * Serializes the document to HTML.
     */
    getHTML: () => string;
    /**
     * The document as loss-less JSON.
     */
    getJSON: () => unknown;
    /**
     * The document as one HTML string per block.
     */
    getBlocks: () => string[];
    /**
     * Plain-text projection of the document.
     */
    getText: () => string;
    /**
     * Markdown projection of the document.
     */
    getMarkdown: () => string;
    /**
     * Replaces the document with the given value.
     */
    setValue: (value: EditorValue) => void;
}

/**
 * Slot props of `p-editor-toolbar`.
 *
 * @group Interface
 */
export interface EditorToolbarSlotProps {
    /**
     * The imperative command surface.
     */
    commands: EditorCommands;
    /**
     * The formatting snapshot at the current selection.
     */
    state: EditorFormatState;
    /**
     * Commands contributed by plugins, namespaced by plugin name.
     */
    plugins: EditorPluginCommands;
    /**
     * The same map under the name the prose uses.
     */
    pluginCommands: EditorPluginCommands;
}

/**
 * Slot props of `p-editor-context-toolbar`.
 *
 * @group Interface
 */
export interface EditorContextToolbarSlotProps extends EditorToolbarSlotProps {
    /**
     * Whether the overflow panel is open.
     */
    moreActive: boolean;
    /**
     * Opens or closes the overflow panel.
     */
    toggleMore: (event?: Event) => void;
    /**
     * Closes the toolbar.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-context-toolbar-more`.
 *
 * @group Interface
 */
export interface EditorContextToolbarMoreSlotProps {
    /**
     * The imperative command surface.
     */
    commands: EditorCommands;
    /**
     * The formatting snapshot at the current selection.
     */
    state: EditorFormatState;
    /**
     * Closes the overflow panel.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-block-controls`.
 *
 * @group Interface
 */
export interface EditorBlockControlsSlotProps {
    /**
     * Index of the hovered block.
     */
    index: number;
    /**
     * Type of the hovered block.
     */
    blockType: string;
    /**
     * Inserts an empty block after the given index.
     */
    addBlock: (index: number) => void;
    /**
     * Starts a block drag.
     */
    onDragStart: (index: number, event: DragEvent) => void;
    /**
     * Ends a block drag.
     */
    onDragEnd: () => void;
    /**
     * Opens the block menu from the drag handle.
     */
    onDragHandleClick: (index: number, event: MouseEvent) => void;
}

/**
 * Slot props of `p-editor-block-menu`.
 *
 * @group Interface
 */
export interface EditorBlockMenuSlotProps {
    /**
     * Index of the block the menu was opened from.
     */
    blockIndex: number;
    /**
     * Type of that block.
     */
    blockType: string;
    /**
     * The block command set.
     */
    commands: EditorBlockMenuCommands;
    /**
     * The formatting snapshot at the current selection.
     */
    state: EditorFormatState;
    /**
     * The submenu controller shared by the menu and its submenu.
     */
    submenu: EditorSubmenu;
    /**
     * Closes the menu.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-block-submenu`.
 *
 * @group Interface
 */
export interface EditorBlockSubmenuSlotProps {
    /**
     * Name of the open submenu, or null.
     */
    activeSubmenu: string | null;
    /**
     * The block command set.
     */
    commands: EditorBlockMenuCommands;
    /**
     * Type of the block the menu was opened from.
     */
    blockType: string;
    /**
     * The formatting snapshot at the current selection.
     */
    state: EditorFormatState;
    /**
     * Closes the menu.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-slash-menu`.
 *
 * @group Interface
 */
export interface EditorSlashMenuSlotProps {
    /**
     * The insertion command set.
     */
    commands: EditorSlashMenuCommands;
    /**
     * The formatting snapshot at the current selection.
     */
    state: EditorFormatState;
    /**
     * Text typed after the `/`.
     */
    filterText: string;
    /**
     * Caret the palette anchors to.
     */
    position: CaretPosition | null;
    /**
     * Closes the palette.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-mention-menu`.
 *
 * @group Interface
 */
export interface EditorMentionMenuSlotProps<TItem = unknown> {
    /**
     * Candidates resolved for the current query.
     */
    items: TItem[];
    /**
     * The mention command set.
     */
    commands: EditorMentionCommands<TItem>;
    /**
     * Text typed after the `@`.
     */
    filterText: string;
    /**
     * Caret the popover anchors to.
     */
    position: CaretPosition | null;
    /**
     * Closes the popover.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-table-controls`.
 *
 * @group Interface
 */
export interface EditorTableControlsSlotProps {
    /**
     * Geometry of the active table, or null.
     */
    position: TableOverlayRect | null;
    /**
     * The add-row and add-column commands.
     */
    commands: EditorTableControlsCommands;
}

/**
 * Slot props of `p-editor-table-column-menu`.
 *
 * @group Interface
 */
export interface EditorTableColumnMenuSlotProps {
    /**
     * Index of the column the menu was opened from.
     */
    colIndex: number;
    /**
     * Number of columns in the table.
     */
    colCount: number;
    /**
     * The column command set.
     */
    commands: EditorTableColumnCommands;
    /**
     * The submenu controller shared by the menu and its submenu.
     */
    submenu: EditorSubmenu;
    /**
     * Closes the menu.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-table-column-submenu`.
 *
 * @group Interface
 */
export interface EditorTableColumnSubmenuSlotProps extends Omit<EditorTableColumnMenuSlotProps, 'submenu'> {
    /**
     * Name of the open submenu, or null.
     */
    activeSubmenu: string | null;
}

/**
 * Slot props of `p-editor-table-row-menu`.
 *
 * @group Interface
 */
export interface EditorTableRowMenuSlotProps {
    /**
     * Index of the row the menu was opened from.
     */
    rowIndex: number;
    /**
     * Number of rows in the table.
     */
    rowCount: number;
    /**
     * The row command set.
     */
    commands: EditorTableRowCommands;
    /**
     * The submenu controller shared by the menu and its submenu.
     */
    submenu: EditorSubmenu;
    /**
     * Closes the menu.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-table-row-submenu`.
 *
 * @group Interface
 */
export interface EditorTableRowSubmenuSlotProps extends Omit<EditorTableRowMenuSlotProps, 'submenu'> {
    /**
     * Name of the open submenu, or null.
     */
    activeSubmenu: string | null;
}

/**
 * Slot props of `p-editor-table-cell-menu`.
 *
 * @group Interface
 */
export interface EditorTableCellMenuSlotProps {
    /**
     * Whether more than one cell is selected.
     */
    isMultiCellSelected: boolean;
    /**
     * Whether the active cell is merged.
     */
    isCellMerged: boolean;
    /**
     * The cell command set.
     */
    commands: EditorTableCellCommands;
    /**
     * The submenu controller shared by the menu and its submenu.
     */
    submenu: EditorSubmenu;
    /**
     * Closes the menu.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-table-cell-submenu`.
 *
 * @group Interface
 */
export interface EditorTableCellSubmenuSlotProps extends Omit<EditorTableCellMenuSlotProps, 'submenu'> {
    /**
     * Name of the open submenu, or null.
     */
    activeSubmenu: string | null;
}

/**
 * Slot props of the upload overlays.
 *
 * @group Interface
 */
export interface EditorUploadSlotProps {
    /**
     * Opens the file picker.
     */
    selectFiles: () => void;
    /**
     * The files currently in flight.
     */
    uploads: UploadSlotEntry[];
    /**
     * Accepts files dropped on the dropzone.
     */
    onDrop: (event: DragEvent) => void;
    /**
     * Cancels the uploads in flight and closes the overlay.
     */
    dismiss: () => void;
}

/**
 * Slot props of the upload dropzones.
 *
 * @group Interface
 */
export interface EditorUploadDropzoneSlotProps {
    /**
     * Opens the file picker.
     */
    selectFiles: () => void;
    /**
     * Accepts files dropped on the dropzone.
     */
    onDrop: (event: DragEvent) => void;
}

/**
 * Slot props of the upload progress surfaces.
 *
 * @group Interface
 */
export interface EditorUploadProgressSlotProps {
    /**
     * The files currently in flight.
     */
    uploads: UploadSlotEntry[];
    /**
     * Cancels the uploads in flight and closes the overlay.
     */
    dismiss: () => void;
}

/**
 * Slot props of `p-editor-navigator-trigger`.
 *
 * @group Interface
 */
export interface EditorNavigatorTriggerSlotProps {
    /**
     * The document's heading outline.
     */
    headings: EditorHeadingEntry[];
    /**
     * Index of the heading currently in view.
     */
    activeIndex: number;
}

/**
 * Slot props of `p-editor-navigator-menu`.
 *
 * @group Interface
 */
export interface EditorNavigatorMenuSlotProps extends EditorNavigatorTriggerSlotProps {
    /**
     * Scrolls the heading at the given position into view.
     */
    scrollTo: (pos: number) => void;
}

/** Slot template of `p-editor-root`. @group Components */
@Directive({ selector: '[pEditorRootDef]', standalone: true })
export class EditorRootDef {
    readonly template = inject<TemplateRef<SlotContext<EditorRootSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorRootDef, context: unknown): context is SlotContext<EditorRootSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-toolbar`. @group Components */
@Directive({ selector: '[pEditorToolbarDef]', standalone: true })
export class EditorToolbarDef {
    readonly template = inject<TemplateRef<SlotContext<EditorToolbarSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorToolbarDef, context: unknown): context is SlotContext<EditorToolbarSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-context-toolbar`. @group Components */
@Directive({ selector: '[pEditorContextToolbarDef]', standalone: true })
export class EditorContextToolbarDef {
    readonly template = inject<TemplateRef<SlotContext<EditorContextToolbarSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorContextToolbarDef, context: unknown): context is SlotContext<EditorContextToolbarSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-context-toolbar-more`. @group Components */
@Directive({ selector: '[pEditorContextToolbarMoreDef]', standalone: true })
export class EditorContextToolbarMoreDef {
    readonly template = inject<TemplateRef<SlotContext<EditorContextToolbarMoreSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorContextToolbarMoreDef, context: unknown): context is SlotContext<EditorContextToolbarMoreSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-block-controls`. @group Components */
@Directive({ selector: '[pEditorBlockControlsDef]', standalone: true })
export class EditorBlockControlsDef {
    readonly template = inject<TemplateRef<SlotContext<EditorBlockControlsSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorBlockControlsDef, context: unknown): context is SlotContext<EditorBlockControlsSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-block-menu`. @group Components */
@Directive({ selector: '[pEditorBlockMenuDef]', standalone: true })
export class EditorBlockMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorBlockMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorBlockMenuDef, context: unknown): context is SlotContext<EditorBlockMenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-block-submenu`. @group Components */
@Directive({ selector: '[pEditorBlockSubmenuDef]', standalone: true })
export class EditorBlockSubmenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorBlockSubmenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorBlockSubmenuDef, context: unknown): context is SlotContext<EditorBlockSubmenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-slash-menu`. @group Components */
@Directive({ selector: '[pEditorSlashMenuDef]', standalone: true })
export class EditorSlashMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorSlashMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorSlashMenuDef, context: unknown): context is SlotContext<EditorSlashMenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-mention-menu`. @group Components */
@Directive({ selector: '[pEditorMentionMenuDef]', standalone: true })
export class EditorMentionMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorMentionMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorMentionMenuDef, context: unknown): context is SlotContext<EditorMentionMenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-controls`. @group Components */
@Directive({ selector: '[pEditorTableControlsDef]', standalone: true })
export class EditorTableControlsDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableControlsSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableControlsDef, context: unknown): context is SlotContext<EditorTableControlsSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-column-menu`. @group Components */
@Directive({ selector: '[pEditorTableColumnMenuDef]', standalone: true })
export class EditorTableColumnMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableColumnMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableColumnMenuDef, context: unknown): context is SlotContext<EditorTableColumnMenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-column-submenu`. @group Components */
@Directive({ selector: '[pEditorTableColumnSubmenuDef]', standalone: true })
export class EditorTableColumnSubmenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableColumnSubmenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableColumnSubmenuDef, context: unknown): context is SlotContext<EditorTableColumnSubmenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-row-menu`. @group Components */
@Directive({ selector: '[pEditorTableRowMenuDef]', standalone: true })
export class EditorTableRowMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableRowMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableRowMenuDef, context: unknown): context is SlotContext<EditorTableRowMenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-row-submenu`. @group Components */
@Directive({ selector: '[pEditorTableRowSubmenuDef]', standalone: true })
export class EditorTableRowSubmenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableRowSubmenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableRowSubmenuDef, context: unknown): context is SlotContext<EditorTableRowSubmenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-cell-menu`. @group Components */
@Directive({ selector: '[pEditorTableCellMenuDef]', standalone: true })
export class EditorTableCellMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableCellMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableCellMenuDef, context: unknown): context is SlotContext<EditorTableCellMenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-table-cell-submenu`. @group Components */
@Directive({ selector: '[pEditorTableCellSubmenuDef]', standalone: true })
export class EditorTableCellSubmenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorTableCellSubmenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorTableCellSubmenuDef, context: unknown): context is SlotContext<EditorTableCellSubmenuSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-image-upload`. @group Components */
@Directive({ selector: '[pEditorImageUploadDef]', standalone: true })
export class EditorImageUploadDef {
    readonly template = inject<TemplateRef<SlotContext<EditorUploadSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorImageUploadDef, context: unknown): context is SlotContext<EditorUploadSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-image-upload-dropzone`. @group Components */
@Directive({ selector: '[pEditorImageUploadDropzoneDef]', standalone: true })
export class EditorImageUploadDropzoneDef {
    readonly template = inject<TemplateRef<SlotContext<EditorUploadDropzoneSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorImageUploadDropzoneDef, context: unknown): context is SlotContext<EditorUploadDropzoneSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-image-upload-progress`. @group Components */
@Directive({ selector: '[pEditorImageUploadProgressDef]', standalone: true })
export class EditorImageUploadProgressDef {
    readonly template = inject<TemplateRef<SlotContext<EditorUploadProgressSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorImageUploadProgressDef, context: unknown): context is SlotContext<EditorUploadProgressSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-document-upload`. @group Components */
@Directive({ selector: '[pEditorDocumentUploadDef]', standalone: true })
export class EditorDocumentUploadDef {
    readonly template = inject<TemplateRef<SlotContext<EditorUploadSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorDocumentUploadDef, context: unknown): context is SlotContext<EditorUploadSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-document-upload-dropzone`. @group Components */
@Directive({ selector: '[pEditorDocumentUploadDropzoneDef]', standalone: true })
export class EditorDocumentUploadDropzoneDef {
    readonly template = inject<TemplateRef<SlotContext<EditorUploadDropzoneSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorDocumentUploadDropzoneDef, context: unknown): context is SlotContext<EditorUploadDropzoneSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-document-upload-progress`. @group Components */
@Directive({ selector: '[pEditorDocumentUploadProgressDef]', standalone: true })
export class EditorDocumentUploadProgressDef {
    readonly template = inject<TemplateRef<SlotContext<EditorUploadProgressSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorDocumentUploadProgressDef, context: unknown): context is SlotContext<EditorUploadProgressSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-navigator-trigger`. @group Components */
@Directive({ selector: '[pEditorNavigatorTriggerDef]', standalone: true })
export class EditorNavigatorTriggerDef {
    readonly template = inject<TemplateRef<SlotContext<EditorNavigatorTriggerSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorNavigatorTriggerDef, context: unknown): context is SlotContext<EditorNavigatorTriggerSlotProps> {
        return true;
    }
}

/** Slot template of `p-editor-navigator-menu`. @group Components */
@Directive({ selector: '[pEditorNavigatorMenuDef]', standalone: true })
export class EditorNavigatorMenuDef {
    readonly template = inject<TemplateRef<SlotContext<EditorNavigatorMenuSlotProps>>>(TemplateRef);

    static ngTemplateContextGuard(_directive: EditorNavigatorMenuDef, context: unknown): context is SlotContext<EditorNavigatorMenuSlotProps> {
        return true;
    }
}
