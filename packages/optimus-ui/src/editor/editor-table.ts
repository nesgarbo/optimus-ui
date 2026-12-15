import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, inject, ViewEncapsulation } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import type { EditorPartPassThrough } from '@openng/optimus-ui/types/editor';
import { createTableControlsCommands } from './core/tables';
import { EditorRoot } from './editor';
import { TABLE_CELL_MENU_CONTEXT, TABLE_COLUMN_MENU_CONTEXT, TABLE_CONTROLS_CONTEXT, TABLE_ROW_MENU_CONTEXT } from './editor-contexts';
import { EditorTableCellMenuDef, EditorTableCellSubmenuDef, EditorTableColumnMenuDef, EditorTableColumnSubmenuDef, EditorTableControlsDef, EditorTableRowMenuDef, EditorTableRowSubmenuDef } from './editor-defs';
import { anchorStyle, createSubmenuController, useAnchorTick, usePopoverKeys } from './editor-popover';

/**
 * The floating add-row and add-column controls pinned to the active table. Renderless: it hands the
 * geometry and the two commands to the widget the host projects.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-controls',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (tableControlsDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [
        {
            provide: TABLE_CONTROLS_CONTEXT,
            useFactory: () => {
                const controls = inject(EditorTableControls);

                return { position: controls.position, commands: controls.commands };
            }
        }
    ],
    host: { class: 'p-editor-table-controls-host', 'data-scope': 'editor' }
})
export class EditorTableControls extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableControls';

    private readonly root = inject(EditorRoot);

    private unregister?: () => void;

    readonly tableControlsDef = contentChild(EditorTableControlsDef);

    /**
     * Geometry of the active table, or null when the cursor is outside one.
     */
    readonly position = this.root.tableRect;

    /**
     * The add-row and add-column commands.
     */
    readonly commands = computed(() => createTableControlsCommands(() => this.root.getView()));

    /**
     * The slot surface handed to `pEditorTableControlsDef`.
     */
    readonly slotContext = computed(() => {
        const props = { position: this.position(), commands: this.commands() };

        return { ...props, $implicit: props };
    });

    onInit(): void {
        this.unregister = this.root.registerPart('table-controls');
    }

    onDestroy(): void {
        this.unregister?.();
    }
}

/**
 * The column action popover, opened from the column trigger.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-column-menu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (columnMenuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        }
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [
        {
            provide: TABLE_COLUMN_MENU_CONTEXT,
            useFactory: () => {
                const menu = inject(EditorTableColumnMenu);

                return { colIndex: menu.colIndex, colCount: menu.colCount, commands: menu.commands, submenu: menu.submenu, dismiss: () => menu.dismiss() };
            }
        }
    ],
    host: {
        class: 'p-editor-popover-menu',
        'data-scope': 'editor',
        'data-part': 'table-column-menu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!open()',
        '[style]': 'anchor()'
    }
})
export class EditorTableColumnMenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableColumnMenu';

    private readonly root = inject(EditorRoot);

    readonly columnMenuDef = contentChild(EditorTableColumnMenuDef);

    /**
     * The submenu controller both halves of the menu share.
     */
    readonly submenu = createSubmenuController();

    /**
     * Whether the menu is on screen.
     */
    readonly open = computed(() => !!this.root.columnMenuAnchor());

    /**
     * Index of the column the menu was opened from.
     */
    readonly colIndex = computed(() => this.root.columnMenuAnchor()?.colIndex ?? 0);

    /**
     * Number of columns in the table.
     */
    readonly colCount = computed(() => this.root.activeTable()?.colCount ?? 0);

    /**
     * The column command set.
     */
    readonly commands = computed(() => this.root.getTableColumnCommands(this.colIndex(), () => this.dismiss()));

    /**
     * Where the menu sits, in viewport coordinates.
     */
    private readonly tick = useAnchorTick(this.open);

    readonly anchor = computed(() => {
        this.tick();

        return anchorStyle(this.root.columnMenuAnchor()?.anchor ?? null);
    });

    /**
     * The slot surface handed to `pEditorTableColumnMenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = { colIndex: this.colIndex(), colCount: this.colCount(), commands: this.commands(), submenu: this.submenu, dismiss: () => this.dismiss() };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.open, onDismiss: () => this.dismiss() });
    }

    /**
     * Closes the menu and any submenu open under it.
     */
    dismiss(): void {
        this.submenu.close();
        this.root.closeTableMenus();
    }
}

/**
 * The nested panel of the column menu.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-column-submenu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (columnSubmenuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-editor-popover-submenu',
        'data-scope': 'editor',
        'data-part': 'table-column-submenu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!open()',
        '[style]': 'anchor()'
    }
})
export class EditorTableColumnSubmenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableColumnSubmenu';

    private readonly menu = inject(EditorTableColumnMenu);

    readonly columnSubmenuDef = contentChild(EditorTableColumnSubmenuDef);

    /**
     * Whether a submenu key is open on the parent menu.
     */
    readonly open = computed(() => !!this.menu.submenu.activeSignal());

    /**
     * Where the panel sits, alongside the parent menu.
     */
    private readonly tick = useAnchorTick(this.open);

    readonly anchor = computed(() => {
        this.tick();

        return anchorStyle(this.menu.submenu.anchorSignal(), { width: 200, height: 200 });
    });

    /**
     * The slot surface handed to `pEditorTableColumnSubmenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = {
            activeSubmenu: this.menu.submenu.activeSignal(),
            colIndex: this.menu.colIndex(),
            colCount: this.menu.colCount(),
            commands: this.menu.commands(),
            dismiss: () => this.menu.dismiss()
        };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.open, onDismiss: () => this.menu.submenu.close() });
    }
}

/**
 * The row action popover, opened from the row trigger.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-row-menu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (rowMenuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        }
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [
        {
            provide: TABLE_ROW_MENU_CONTEXT,
            useFactory: () => {
                const menu = inject(EditorTableRowMenu);

                return { rowIndex: menu.rowIndex, rowCount: menu.rowCount, commands: menu.commands, submenu: menu.submenu, dismiss: () => menu.dismiss() };
            }
        }
    ],
    host: {
        class: 'p-editor-popover-menu',
        'data-scope': 'editor',
        'data-part': 'table-row-menu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!open()',
        '[style]': 'anchor()'
    }
})
export class EditorTableRowMenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableRowMenu';

    private readonly root = inject(EditorRoot);

    readonly rowMenuDef = contentChild(EditorTableRowMenuDef);

    /**
     * The submenu controller both halves of the menu share.
     */
    readonly submenu = createSubmenuController();

    /**
     * Whether the menu is on screen.
     */
    readonly open = computed(() => !!this.root.rowMenuAnchor());

    /**
     * Index of the row the menu was opened from.
     */
    readonly rowIndex = computed(() => this.root.rowMenuAnchor()?.rowIndex ?? 0);

    /**
     * Number of rows in the table.
     */
    readonly rowCount = computed(() => this.root.activeTable()?.rowCount ?? 0);

    /**
     * The row command set.
     */
    readonly commands = computed(() => this.root.getTableRowCommands(this.rowIndex(), () => this.dismiss()));

    /**
     * Where the menu sits, in viewport coordinates.
     */
    private readonly tick = useAnchorTick(this.open);

    readonly anchor = computed(() => {
        this.tick();

        return anchorStyle(this.root.rowMenuAnchor()?.anchor ?? null);
    });

    /**
     * The slot surface handed to `pEditorTableRowMenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = { rowIndex: this.rowIndex(), rowCount: this.rowCount(), commands: this.commands(), submenu: this.submenu, dismiss: () => this.dismiss() };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.open, onDismiss: () => this.dismiss() });
    }

    /**
     * Closes the menu and any submenu open under it.
     */
    dismiss(): void {
        this.submenu.close();
        this.root.closeTableMenus();
    }
}

/**
 * The nested panel of the row menu.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-row-submenu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (rowSubmenuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-editor-popover-submenu',
        'data-scope': 'editor',
        'data-part': 'table-row-submenu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!open()',
        '[style]': 'anchor()'
    }
})
export class EditorTableRowSubmenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableRowSubmenu';

    private readonly menu = inject(EditorTableRowMenu);

    readonly rowSubmenuDef = contentChild(EditorTableRowSubmenuDef);

    /**
     * Whether a submenu key is open on the parent menu.
     */
    readonly open = computed(() => !!this.menu.submenu.activeSignal());

    /**
     * Where the panel sits, alongside the parent menu.
     */
    readonly anchor = computed(() => anchorStyle(this.menu.submenu.anchorSignal(), { width: 200, height: 200 }));

    /**
     * The slot surface handed to `pEditorTableRowSubmenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = {
            activeSubmenu: this.menu.submenu.activeSignal(),
            rowIndex: this.menu.rowIndex(),
            rowCount: this.menu.rowCount(),
            commands: this.menu.commands(),
            dismiss: () => this.menu.dismiss()
        };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.open, onDismiss: () => this.menu.submenu.close() });
    }
}

/**
 * The cell action popover, opened from the cell trigger. Acts on the whole multi-cell selection
 * when there is one.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-cell-menu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (cellMenuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        }
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [
        {
            provide: TABLE_CELL_MENU_CONTEXT,
            useFactory: () => {
                const menu = inject(EditorTableCellMenu);

                return { isMultiCellSelected: menu.isMultiCellSelected, isCellMerged: menu.isCellMerged, commands: menu.commands, submenu: menu.submenu, dismiss: () => menu.dismiss() };
            }
        }
    ],
    host: {
        class: 'p-editor-popover-menu',
        'data-scope': 'editor',
        'data-part': 'table-cell-menu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!open()',
        '[style]': 'anchor()'
    }
})
export class EditorTableCellMenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableCellMenu';

    private readonly root = inject(EditorRoot);

    readonly cellMenuDef = contentChild(EditorTableCellMenuDef);

    /**
     * The submenu controller both halves of the menu share.
     */
    readonly submenu = createSubmenuController();

    /**
     * Whether the menu is on screen.
     */
    readonly open = computed(() => !!this.root.cellMenuAnchor());

    /**
     * Whether more than one cell is selected.
     */
    readonly isMultiCellSelected = computed(() => {
        this.root.state();

        return this.root.getIsMultiCellSelected();
    });

    /**
     * Whether the active cell is merged.
     */
    readonly isCellMerged = computed(() => {
        this.root.state();

        return this.root.getIsCellMerged();
    });

    /**
     * The cell command set.
     */
    readonly commands = computed(() => this.root.getTableCellCommands(() => this.dismiss()));

    /**
     * Where the menu sits, in viewport coordinates.
     */
    private readonly tick = useAnchorTick(this.open);

    readonly anchor = computed(() => {
        this.tick();

        return anchorStyle(this.root.cellMenuAnchor()?.anchor ?? null);
    });

    /**
     * The slot surface handed to `pEditorTableCellMenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = { isMultiCellSelected: this.isMultiCellSelected(), isCellMerged: this.isCellMerged(), commands: this.commands(), submenu: this.submenu, dismiss: () => this.dismiss() };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.open, onDismiss: () => this.dismiss() });
    }

    /**
     * Closes the menu and any submenu open under it.
     */
    dismiss(): void {
        this.submenu.close();
        this.root.closeTableMenus();
    }
}

/**
 * The nested panel of the cell menu.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-table-cell-submenu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (cellSubmenuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-editor-popover-submenu',
        'data-scope': 'editor',
        'data-part': 'table-cell-submenu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!open()',
        '[style]': 'anchor()'
    }
})
export class EditorTableCellSubmenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorTableCellSubmenu';

    private readonly menu = inject(EditorTableCellMenu);

    readonly cellSubmenuDef = contentChild(EditorTableCellSubmenuDef);

    /**
     * Whether a submenu key is open on the parent menu.
     */
    readonly open = computed(() => !!this.menu.submenu.activeSignal());

    /**
     * Where the panel sits, alongside the parent menu.
     */
    readonly anchor = computed(() => anchorStyle(this.menu.submenu.anchorSignal(), { width: 200, height: 200 }));

    /**
     * The slot surface handed to `pEditorTableCellSubmenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = {
            activeSubmenu: this.menu.submenu.activeSignal(),
            isMultiCellSelected: this.menu.isMultiCellSelected(),
            isCellMerged: this.menu.isCellMerged(),
            commands: this.menu.commands(),
            dismiss: () => this.menu.dismiss()
        };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.open, onDismiss: () => this.menu.submenu.close() });
    }
}
