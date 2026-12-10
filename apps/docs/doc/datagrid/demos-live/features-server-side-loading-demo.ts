import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { createProducts, type Product } from '../data/products';

type Placeholder = 'overlay' | 'skeleton';
type Row = Product | { id: number; pending: true };

const PENDING: Row[] = Array.from({ length: 8 }, (_, i) => ({ id: -1 - i, pending: true as const }));

@Component({
    selector: 'data-grid-loading-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, ProgressSpinner, SelectButton, Skeleton],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="loading-placeholder">While loading show</span>
            <p-selectbutton
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="placeholders"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                [(ngModel)]="placeholder"
                ariaLabelledBy="loading-placeholder"
            />
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="loading()" (click)="reload()">Reload</button>
        </div>
        <p-data-grid-root [data]="shown()" dataKey="id" ariaLabel="Products, reloaded on demand" [loading]="loading() && placeholder() === 'overlay'" [attr.aria-busy]="loading()">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-loading>
                    <p-progressspinner strokeWidth="4" [style]="{ width: '2.5rem', height: '2.5rem' }" ariaLabel="Loading products" />
                </p-data-grid-loading>
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="130"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of shown()">
                            @for (field of fields; track field) {
                                <p-data-grid-cell [field]="field">
                                    @if (isPending(item)) {
                                        <p-skeleton height="0.875rem" width="60%" />
                                    } @else {
                                        {{ item[field] }}
                                    }
                                </p-data-grid-cell>
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesServerSideLoadingDemo {
    readonly fields = ['name', 'category', 'price'] as const;
    readonly placeholders: { label: string; value: Placeholder }[] = [
        { label: 'A spinner over the rows', value: 'overlay' },
        { label: 'Skeleton rows', value: 'skeleton' }
    ];
    readonly placeholder = signal<Placeholder>('overlay');
    readonly loading = signal(false);
    readonly rows = signal<Product[]>(createProducts(40));
    readonly shown = computed<Row[]>(() => (this.loading() && this.placeholder() === 'skeleton' ? PENDING : this.rows()));
    private seed = 1;
    private timer: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    }

    isPending(row: Row): row is { id: number; pending: true } {
        return 'pending' in row;
    }

    reload(): void {
        this.loading.set(true);
        this.timer = setTimeout(() => {
            this.rows.set(createProducts(40, ++this.seed));
            this.loading.set(false);
        }, 1200);
    }
}
