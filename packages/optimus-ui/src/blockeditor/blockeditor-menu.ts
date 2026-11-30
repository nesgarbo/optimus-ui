import { afterNextRender, afterRenderEffect, booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import type { BlockCommand } from '@openng/optimus-ui/types/blockeditor';

/** Where a menu opens from, in pixels of the editor, and where that is on the screen. */
export interface BlockMenuAnchor {
    left: number;
    top: number;
    bottom: number;
    /** `top` and `bottom` in pixels of the window, to see whether the menu fits below. */
    viewportTop: number;
    viewportBottom: number;
}

interface Row {
    kind: 'group' | 'item';
    key: string;
    heading?: string;
    item?: BlockCommand;
    index?: number;
}

/**
 * The menu over the document: a list in the look of the menus of the library, for the slash menu (`listbox`) and for the menu of a
 * block (`menu`). The focus stays where it was - in the editor for the first - and the active entry is told by `aria-activedescendant`
 * on the element that holds the focus.
 *
 * @group Components
 */
@Component({
    selector: 'p-blockeditor-menu',
    standalone: true,
    template: `
        @for (row of rows(); track row.key) {
            @if (row.kind === 'group') {
                <div class="p-blockeditor-menu-group" role="presentation">{{ row.heading }}</div>
            } @else {
                <div
                    [attr.id]="menuId() + '-' + row.index"
                    [attr.role]="itemRole()"
                    class="p-blockeditor-menu-item"
                    [class.p-blockeditor-menu-item-active]="row.index === active()"
                    [attr.aria-selected]="role() === 'listbox' ? row.index === active() : null"
                    [attr.data-p-focus]="row.index === active() ? '' : null"
                    (mouseenter)="hover.emit(row.index!)"
                    (click)="choose.emit(row.item!)"
                >
                    @if (row.item!.icon; as icon) {
                        <span class="p-blockeditor-menu-icon" aria-hidden="true">
                            @if (isIconClass(icon)) {
                                <i [class]="icon"></i>
                            } @else {
                                {{ icon }}
                            }
                        </span>
                    }
                    <span class="p-blockeditor-menu-text">
                        <span class="p-blockeditor-menu-label">{{ row.item!.label }}</span>
                        @if (row.item!.description) {
                            <small class="p-blockeditor-menu-description">{{ row.item!.description }}</small>
                        }
                    </span>
                    @if (row.item!.shortcut) {
                        <kbd class="p-blockeditor-menu-shortcut" aria-hidden="true">{{ row.item!.shortcut }}</kbd>
                    }
                </div>
            }
        } @empty {
            <div class="p-blockeditor-menu-empty" role="presentation">{{ emptyText() }}</div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-blockeditor-menu',
        '[attr.role]': 'role()',
        '[attr.id]': 'menuId()',
        '[attr.aria-label]': 'label()',
        '[attr.tabindex]': 'focusable() ? -1 : null',
        '[style.left.px]': 'anchor().left',
        '[style.top.px]': 'top()',
        '(mousedown)': 'keepFocus($event)'
    }
})
export class BlockEditorMenu {
    private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly items = input.required<readonly BlockCommand[]>();
    readonly active = input(0);
    readonly menuId = input.required<string>();
    readonly label = input<string | undefined>(undefined);
    readonly role = input<'listbox' | 'menu'>('listbox');
    readonly emptyText = input('');
    /** Whether the entries are shown under the headings of their groups. */
    readonly grouped = input(true, { transform: booleanAttribute });
    readonly anchor = input.required<BlockMenuAnchor>();
    /** Whether the menu takes the focus when it is clicked, as the menu of a block does. */
    readonly focusable = input(false, { transform: booleanAttribute });

    readonly choose = output<BlockCommand>();
    readonly hover = output<number>();

    protected readonly itemRole = computed(() => (this.role() === 'menu' ? 'menuitem' : 'option'));

    private readonly height = signal(0);
    private readonly flipped = signal(false);

    protected readonly top = computed(() => {
        const anchor = this.anchor();

        return this.flipped() ? Math.max(anchor.top - this.height() - 4, 0) : anchor.bottom + 4;
    });

    protected readonly rows = computed<Row[]>(() => {
        const rows: Row[] = [];
        let group: string | undefined;

        this.items().forEach((item, index) => {
            if (this.grouped() && item.group && item.group !== group) rows.push({ kind: 'group', key: `g:${item.group}`, heading: item.group });

            group = item.group;
            rows.push({ kind: 'item', key: `i:${item.id}`, item, index });
        });

        return rows;
    });

    constructor() {
        // Opens below its anchor, and above it when it would run off the window and there is room above.
        afterRenderEffect(() => {
            const anchor = this.anchor();

            this.items();

            const height = this.el.nativeElement.offsetHeight;
            const view = this.el.nativeElement.ownerDocument.defaultView?.innerHeight ?? 0;

            this.height.set(height);
            this.flipped.set(anchor.viewportBottom + 4 + height > view - 8 && anchor.viewportTop - height - 4 > 8);
        });

        // The entry that is active stays in sight when the keys walk down a list that scrolls.
        afterRenderEffect(() => {
            this.active();
            this.items();

            const entry = this.el.nativeElement.querySelector('.p-blockeditor-menu-item-active') as HTMLElement | null;

            entry?.scrollIntoView?.({ block: 'nearest' });
        });

        afterNextRender(() => this.height.set(this.el.nativeElement.offsetHeight));
    }

    protected isIconClass(icon: string): boolean {
        return /(^|\s)pi-/.test(icon);
    }

    protected keepFocus(event: MouseEvent): void {
        if (!this.focusable()) event.preventDefault();
    }
}
