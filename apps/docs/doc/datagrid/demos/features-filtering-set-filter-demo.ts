import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject, signal } from '@angular/core';
import { DataGridParts, DataGridSetFilterUI, type DataGridSetFilterValuesParams } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-set-filter-demo',
    imports: [DataGridParts, DataGridSetFilterUI, ButtonDirective, Tag],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a values filter per column">
            <p-data-grid-toolbar ariaLabel="Status filter">
                <span>Status, applied on each check, counted over every row</span>
                <p-data-grid-set-filter #status="pDataGridSetFilter" class="flex flex-col gap-1 w-72 max-w-full" field="status" display="row" [values]="statuses" [otherFilters]="false" [itemHeight]="36" [scrollHeight]="120">
                    <div
                        role="listbox"
                        class="overflow-auto"
                        aria-multiselectable="true"
                        tabindex="0"
                        [id]="status.listId"
                        [attr.aria-label]="status.listLabel()"
                        [attr.aria-activedescendant]="status.activeId()"
                        [style.max-height.px]="status.scrollHeight()"
                        (scroll)="status.onScroll($event)"
                        (keydown)="status.onListKey($event)"
                    >
                        <div [style.height.px]="status.totalHeight()">
                            <div [style.transform]="status.offsetTransform()">
                                @for (item of status.items(); track item.id) {
                                    <div
                                        role="option"
                                        class="flex items-center gap-2"
                                        [id]="item.id"
                                        [attr.aria-selected]="item.selected"
                                        [attr.data-active]="item.active ? '' : null"
                                        [style.height.px]="status.itemHeight()"
                                        [style.background]="item.active ? 'var(--p-data-grid-row-hover-background)' : null"
                                        (click)="status.onOptionClick(item)"
                                    >
                                        <span class="inline-flex w-4 justify-center" aria-hidden="true">
                                            @if (item.selected) {
                                                <i class="pi pi-check" aria-hidden="true"></i>
                                            }
                                        </span>
                                        <p-tag class="badge" [value]="item.text" />
                                        <small class="ms-auto">{{ item.countText }}</small>
                                    </div>
                                }
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between gap-2">
                        <small role="status">{{ status.canApply() ? status.status() : 'Check at least one value' }}</small>
                        <button pButton type="button" severity="secondary" [text]="true" (click)="status.clear()">Clear</button>
                    </div>
                </p-data-grid-set-filter>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-menu>
                                        <ng-template pDataGridColumnMenuDef let-menu>
                                            <button
                                                pButton
                                                type="button"
                                                severity="secondary"
                                                [text]="true"
                                                [rounded]="true"
                                                [iconOnly]="true"
                                                tabindex="-1"
                                                [attr.aria-label]="'Filter ' + menu.title"
                                                [attr.popovertarget]="'set-filter-' + menu.field"
                                            >
                                                <i class="pi pi-filter" aria-hidden="true"></i>
                                            </button>
                                            <div class="panel" [id]="'set-filter-' + menu.field" popover="auto" role="dialog" [attr.aria-label]="'Filter ' + menu.title" (beforetoggle)="opening($event, menu.field)" (toggle)="toggled($event)">
                                                @if (open() === menu.field) {
                                                    <p-data-grid-set-filter-ui [values]="menu.field === 'category' ? categories : undefined" [otherFilters]="menu.field !== 'country'" [itemHeight]="34" (keydown.enter)="close($event)" />
                                                }
                                            </div>
                                        </ng-template>
                                    </p-data-grid-column-menu>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        .panel {
            position: fixed;
            inset: auto;
            margin: 0;
            padding: 0.75rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringSetFilterDemo {
    readonly statuses = ['In Stock', 'Low Stock', 'Out of Stock'];
    readonly rows = createProducts(50_000);

    readonly categories = ({ signal }: DataGridSetFilterValuesParams): Promise<readonly string[]> =>
        new Promise((resolve, reject) => {
            const timer = setTimeout(() => resolve([...new Set(this.rows.map((row) => row.category))]), 300);

            signal.addEventListener('abort', () => {
                clearTimeout(timer);
                reject(signal.reason);
            });
        });
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 220, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 150, dataType: undefined },
        { field: 'country', title: 'Country', flex: 1, minWidth: 150, dataType: undefined },
        { field: 'status', title: 'Status', flex: 1, minWidth: 150, dataType: undefined },
        { field: 'rating', title: 'Rating', flex: 1, minWidth: 120, dataType: 'number' as const },
        { field: 'created', title: 'Created', flex: 1, minWidth: 150, dataType: 'date' as const }
    ];

    readonly open = signal<string | null>(null);
    private readonly changes = inject(ChangeDetectorRef);
    private follow: (() => void) | null = null;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.follow?.());
    }

    opening(event: Event, field: string): void {
        if ((event as ToggleEvent).newState !== 'open') return;

        this.open.set(field);
        this.changes.detectChanges();
    }

    toggled(event: Event): void {
        const panel = event.target as HTMLElement;

        this.follow?.();
        this.follow = null;

        if ((event as ToggleEvent).newState !== 'open') {
            if (this.open() === panel.id.slice('set-filter-'.length)) this.open.set(null);

            return;
        }

        this.place(panel);
        if (!panel.contains(panel.ownerDocument.activeElement)) panel.querySelector<HTMLInputElement>('input[type="search"]')?.focus();

        this.follow = this.anchor(panel);
    }

    private anchor(panel: HTMLElement): () => void {
        const view = panel.ownerDocument.defaultView!;
        let frame = 0;

        const update = () => {
            frame ||= view.requestAnimationFrame(() => {
                frame = 0;
                this.place(panel);
            });
        };

        const observer = new ResizeObserver(update);

        observer.observe(panel);
        view.addEventListener('scroll', update, { capture: true, passive: true });
        view.addEventListener('resize', update, { passive: true });

        return () => {
            view.cancelAnimationFrame(frame);
            observer.disconnect();
            view.removeEventListener('scroll', update, { capture: true });
            view.removeEventListener('resize', update);
        };
    }

    private place(panel: HTMLElement): void {
        const button = (panel.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>(`[popovertarget="${panel.id}"]`);
        const box = button?.getBoundingClientRect();

        if (!box) return;

        const view = panel.ownerDocument.defaultView!;

        if (box.bottom < 0 || box.top > view.innerHeight) {
            panel.hidePopover();

            return;
        }

        const rtl = view.getComputedStyle(panel).direction === 'rtl';
        const start = rtl ? box.right - panel.offsetWidth : box.left;

        panel.style.left = `${Math.max(8, Math.min(start, view.innerWidth - panel.offsetWidth - 8))}px`;
        const below = box.bottom + 4;
        const above = box.top - 4 - panel.offsetHeight;
        const top = below + panel.offsetHeight + 8 <= view.innerHeight || above < 8 ? below : above;

        panel.style.top = `${Math.max(8, Math.min(top, view.innerHeight - panel.offsetHeight - 8))}px`;
    }

    close(event: Event): void {
        (event.target as HTMLElement).closest<HTMLElement>('[popover]')?.hidePopover();
    }
}
