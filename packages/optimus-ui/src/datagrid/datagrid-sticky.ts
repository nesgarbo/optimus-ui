import { DestroyRef, Directive, Injector, ViewContainerRef, computed, effect, inject, untracked, type ViewRef } from '@angular/core';
import { DATA_GRID_CONTEXT } from './datagrid-context';
import { DATA_GRID_KIND_RENDERERS, DataGridRowEntry } from './datagrid-parts';

/**
 * Sticky group rows: the group rows that lead the row at the top of the view stay under the header. They are the same group rows the body draws
 * (same template, same toggle), stacked in the `sticky-groups` element, and the next group pushes them out.
 *
 * @module datagrid-sticky
 */

/**
 * Put it on an `ng-container` inside the `sticky-groups` element of the body: it draws the held group rows there and shows or hides the
 * element. Without `stickyGroupRows` the element stays hidden.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridStickyGroups]', standalone: true, exportAs: 'pDataGridStickyGroups' })
export class DataGridStickyGroups {
    private readonly grid = inject(DATA_GRID_CONTEXT);
    private readonly container = inject(ViewContainerRef);
    private readonly injector = inject(Injector);
    readonly #views = new Map<number, { entry: DataGridRowEntry; view: ViewRef }>();

    /** The group headers held for the row at the top of the view. */
    private readonly held = computed(() => {
        this.grid.orderTick();
        this.grid.dataTick();
        this.grid.viewportTick();
        const engine = this.grid.engine;
        if (!this.grid.stickyGroupRows() || !engine.hasPlugin('group')) return [];
        const scrollTop = engine.viewport.scrollTop;
        const height = engine.getBaseRowHeight();
        const top = Math.max(0, Math.floor(scrollTop / height));
        const list = engine.getStickyGroups(top);
        return list.map((item, i) => ({ ...item, push: Math.min(0, item.endsAt * height - scrollTop - (i + 1) * height) }));
    });

    constructor() {
        const parent = (): HTMLElement | null => this.container.element.nativeElement.parentElement;
        effect(() => {
            const held = this.held();
            const element = parent();
            if (!element) return;
            const top = this.grid.headerHeight();
            untracked(() => {
                element.hidden = held.length === 0;
                element.style.top = `${top}px`;
                this.draw(held);
            });
        });
        inject(DestroyRef).onDestroy(() => this.#views.clear());
    }

    private draw(held: ReadonlyArray<{ endsAt: number; level: number; push: number; viewIndex: number }>): void {
        const engine = this.grid.engine;
        const present = new Set(held.map((item) => engine.getRowId(item.viewIndex)));
        for (const [slot, { view }] of this.#views) {
            if (present.has(slot)) continue;
            const at = this.container.indexOf(view);
            if (at >= 0) this.container.remove(at);
            this.#views.delete(slot);
        }
        const renderer = DATA_GRID_KIND_RENDERERS.group;
        if (!renderer) return;
        held.forEach((item, i) => {
            const slot = engine.getRowId(item.viewIndex);
            let record = this.#views.get(slot);
            if (!record) {
                const entry = new DataGridRowEntry(slot, item.viewIndex, undefined, false, this.grid, this.injector);
                record = { entry, view: renderer.create(entry, this.container, i, this.grid) };
                this.#views.set(slot, record);
            } else {
                record.entry.index = item.viewIndex;
                record.entry.indexSignal.set(item.viewIndex);
                record.entry.viewContext = record.entry.makeViewContext(item.viewIndex, undefined, false);
                renderer.update(record.view, record.entry);
            }
            if (this.container.indexOf(record.view) !== i) this.container.move(record.view, i);
            const row = (record.view as unknown as { rootNodes: Node[] }).rootNodes.find((node): node is HTMLElement => node.nodeType === 1);
            if (row) {
                row.style.position = 'relative';
                row.style.zIndex = String(held.length - i);
                row.style.transform = item.push < 0 ? `translateY(${item.push}px)` : '';
            }
        });
    }
}
