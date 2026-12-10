import { ChangeDetectionStrategy, Component, Directive, ElementRef, computed, effect, forwardRef, signal, untracked, viewChild } from '@angular/core';
import { countText } from './core';
import { DataGridPartBase } from './datagrid-parts';

/** The shared code of `p-data-grid-new-rows` and `[pDataGridNewRows]`: says how many rows arrived above the view and brings the view back to the top. */
@Directive({
    selector: '[pDataGridNewRows]',
    standalone: true,
    exportAs: 'pDataGridNewRows',
    host: { '[attr.hidden]': 'count() > 0 ? null : ""', '[style.top.px]': 'top()' }
})
export class DataGridNewRowsDirective extends DataGridPartBase {
    readonly partName = 'new-rows';
    readonly #cleared = signal(0);

    /** The rows that arrived above the view since it left the top. @group Props */
    readonly count = computed(() => {
        this.grid.dataTick();
        this.grid.orderTick();
        this.grid.requestTick();
        this.#cleared();
        return this.grid.engine.use('live')?.newRows() ?? 0;
    });

    /** The text of the `newRows` label for the count, in the grid's locale. @group Props */
    readonly text = computed(() => {
        this.grid.resolvedLocaleText();
        return countText(this.grid.engine.localeText().newRows, this.count(), this.grid.resolvedLocale());
    });

    protected readonly top = computed(() => {
        this.grid.orderTick();
        this.grid.viewportTick();
        return this.grid.headerHeight();
    });

    constructor() {
        super();
        // The rows above are seen once the view is at the top again.
        effect(() => {
            this.grid.viewportTick();
            untracked(() => {
                const container = this.grid.container();
                if (container && container.scrollTop <= 0 && (this.grid.engine.use('live')?.newRows() ?? 0) > 0) this.clear();
            });
        });
    }

    private clear(): void {
        this.grid.engine.use('live')?.clearNewRows();
        this.#cleared.update((n) => n + 1);
    }

    /** Scrolls to the first row and resets the count to 0. */
    show(): void {
        const container = this.grid.container();
        if (container) container.scrollTop = 0;
        this.grid.engine.setViewport({ scrollTop: 0 });
        this.clear();
    }
}

/** A button under the header with the number of rows that arrived above the view. Put it in the table container, before the table. @group Components */
@Component({
    selector: 'p-data-grid-new-rows',
    standalone: true,
    exportAs: 'pDataGridNewRows',
    template: `
        <button #button type="button" data-scope="datagrid" data-part="new-rows-button" [class]="grid.partClassOf('new-rows-button')" (click)="show()">
            <ng-content>{{ text() }}</ng-content>
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridNewRowsDirective, useExisting: forwardRef(() => DataGridNewRows) }]
})
export class DataGridNewRows extends DataGridNewRowsDirective {
    private readonly button = viewChild<ElementRef<HTMLElement>>('button');

    constructor() {
        super();
        effect(() => {
            const button = this.button()?.nativeElement;
            if (button) this.writePassThrough('button', button, 'newRowsButton');
        });
    }
}
